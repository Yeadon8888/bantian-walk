import * as T from 'three'
import { clamp, mix } from './space'
import { v, makeMesh, Surfaces, tau } from './kit'
import { random } from './geo'
import type { Relief } from './relief'
import { materialMap } from './materials'
export const common = `
uniform float night;
uniform float clockT;
uniform float dusk;
uniform vec3 sunshine;
uniform vec3 haze;
uniform float air;
float sat(float v){return clamp(v,0.,1.);}
float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float value(vec2 v){vec2 fv=fract(v);fv=fv*fv*(3.-2.*fv);vec2 i=floor(v);return mix(mix(hash(i),hash(i+vec2(1,0)),fv.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),fv.x),fv.y);}
uniform sampler2D clearSky;
uniform sampler2D amberSky;
uniform sampler2D midnight;
// Equirectangular U jumps at ±π. Use a fixed sky mip instead of a spurious
// derivative across the seam, which shows up as a vertical dotted line when panning.
vec3 skyColor(vec3 ray){
 vec2 uv=vec2(atan(ray.z,ray.x)*.15915494, asin(clamp(ray.y,-1.,1.))*.31830989+.5);
 vec3 day=textureLod(clearSky,uv+vec2(.481,.002),.21).rgb;
 day=pow(day,vec3(1.,.82,.84))*.925+vec3(.086,.121,.103);
 float onlyNight=sat(night-.13*dusk);
 if(dusk>.001){
  vec3 amber=textureLod(amberSky,vec2(uv.x+.921,uv.y-.028),.22).rgb;
  float warm=1.-smoothstep(.04,.85,ray.y);
  amber=amber*vec3(1.082,.906,.713)+vec3(.098,.046,.018)*warm;
  float sun=pow(sat(dot(ray,sunshine)),7.);
  amber+=vec3(.285,.153,.104)*sun+vec3(1.,.891,.68)*pow(sat(dot(ray,sunshine)),804.);
  day=mix(day,amber,dusk);
 }
 if(onlyNight>.002){
  vec3 stars=textureLod(midnight,vec2(uv.x+.74,uv.y+.028),.38).rgb;
  day=mix(day,stars*vec3(.43,.62,.765)+vec3(.005,.027,.095),onlyNight);
 }
 return mix(haze,day,smoothstep(-.052,.114,ray.y)*.85+.15);
}
vec4 outputColor(vec3 c){return linearToOutputTexel(sRGBTransferEOTF(vec4(max(vec3(0.),c),1.)));}
float distanceFog(float d){return 1.-exp(-pow(max(d*air,0.),1.4));}
`
export class Weather {
  sun = new T.DirectionalLight(0xffebce, 2.25)
  hemi = new T.HemisphereLight(0xcdefff, 0xffdea6, 1.88)
  rim = new T.DirectionalLight(0xa8d7ff, 1.02)
  sky: T.Mesh
  probeTexture = new T.WebGLCubeRenderTarget(512, {
    colorSpace: T.SRGBColorSpace,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  private lastProbe = -1
  u = {
    cityView: { value: null as T.Texture | null },
    clearSky: { value: materialMap('kloofendal_48d_partly_cloudy_puresky', 1, false, true) },
    amberSky: { value: materialMap('kloppenheim_06_puresky', 1, false, true) },
    midnight: { value: materialMap('qwantani_night_puresky', 1, false, true) },
    night: { value: 0 },
    clockT: { value: 0 },
    dusk: { value: 0 },
    sunshine: { value: v() },
    haze: { value: v() },
    air: { value: 0.00068 },
  }
  mode = 0
  level = 0
  warm = 0
  indoors = false
  target = v(0, 0, 0)
  constructor(
    public scene: T.Scene,
    public renderer: T.WebGLRenderer,
    public desert = false,
    public relief?: Relief,
  ) {
    scene.fog = new T.FogExp2(0xc2e5f6, 0.00098)
    scene.add(this.hemi, this.sun, this.rim, this.sun.target)
    this.rim.position.set(-85, 50, -90)
    this.sun.castShadow = true
    const s = this.sun.shadow
    s.mapSize.set(2048, 2048)
    s.normalBias = 0.045
    s.bias = -0.00022
    s.radius = 2
    Object.assign(s.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 940 })
    s.camera.updateProjectionMatrix()
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    this.sky = makeMesh(
      scene,
      new T.SphereGeometry(2700, 36, 22),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: this.u,
        depthWrite: false,
        vertexShader: `varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
        fragmentShader:
          common +
          `
   varying vec3 direction;
   void main(){
    vec3 d=normalize(direction);vec3 rgb=skyColor(d);
    if(night>.72 && d.y>.08){
     float m=length(d-normalize(vec3(-.25,.48,-.95)));
     rgb+=night*vec3(.86,.97,1.)*(1.-smoothstep(.022,.023,m)+.144*exp(-12.*m));
    }
    gl_FragColor=outputColor(rgb);
   }`,
      }),
      false,
      false,
    )
    this.sky.layers.enable(2)
    this.sky.frustumCulled = false
    this.sky.renderOrder = 300
    if (!desert && !relief) this.hills()
    this.set(0, true)
  }
  private hills() {
    for (let k = 0; k < 3; k++) {
      const s = new Surfaces(),
        rng = random(k * 2378 + 132)
      const n = 214
      for (let i = 0; i <= n; i++) {
        const a = (tau * (i % n)) / n
        let h =
          35 +
          53 * k +
          38 * Math.sin(a * 4 + 1.7 * k) +
          21 * Math.sin(a * 9 + k) +
          14 * Math.sin(a * 18 + 3) +
          Math.sin(a * 35 + 1.6 * k) * 4 +
          rng() * 10
        h += k === 0 ? Math.max(0, Math.cos(a - 1.4)) * 112 : 79
        for (let j = 0; j < 6; j++) {
          const t = j / 5,
            rad = 720 + k * 380 + t * 420 + rng() * 38
          const c = new T.Color(0x447d6c)
            .lerp(new T.Color(0x669b93), 0.29 * k)
            .multiplyScalar(0.66 + rng() * 0.28 + t * 0.15)
          const a0 = s.vertex(
            Math.cos(a) * rad,
            t * h - 28,
            Math.sin(a) * rad,
            [0, 1, 0],
            0,
            0,
            undefined,
            c,
          )
          if (j && i) s.ids.push(a0 - 7, a0 - 6, a0, a0 - 7, a0, a0 - 1)
        }
      }
      makeMesh(
        this.scene,
        s.build(),
        new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
        false,
        false,
      ).layers.enable(2)
    }
  }
  /** Rebuild a low-cost, view-independent cubemap of the district on a time change. */
  bake(origin: [number, number, number] = [0, 16, 64]) {
    if (this.lastProbe === this.mode) return
    if (
      Math.abs(this.level - (this.mode === 2 ? 1 : this.mode === 1 ? 0.19 : 0)) > 0.009 ||
      Math.abs(this.warm - (this.mode === 1 ? 1 : 0)) > 0.01
    )
      return
    this.lastProbe = this.mode
    const { renderer: r, scene } = this
    const cam = new T.CubeCamera(0.28, 3100, this.probeTexture)
    cam.position.set(...origin)
    cam.layers.set(2)
    const before = r.shadowMap.autoUpdate,
      need = r.shadowMap.needsUpdate
    r.shadowMap.autoUpdate = false
    r.shadowMap.needsUpdate = false
    this.u.cityView.value = null
    try {
      scene.traverse((o) => {
        if (o instanceof T.Light) o.layers.enable(2)
      })
      cam.update(r, scene)
    } finally {
      this.u.cityView.value = this.probeTexture.texture
      r.shadowMap.autoUpdate = before
      r.shadowMap.needsUpdate = need
    }
  }
  set(mode: number, now = false) {
    this.mode = mode
    if (now) {
      this.level = mode === 2 ? 1 : mode === 1 ? 0.19 : 0
      this.warm = mode === 1 ? 1 : 0
    }
  }
  update(t: number, dt: number, cam: T.Camera, center: T.Vector3) {
    const k = 1 - Math.exp(-dt * 3.25)
    this.level = mix(this.level, this.mode === 2 ? 1 : this.mode === 1 ? 0.19 : 0, k)
    this.warm = mix(this.warm, this.mode === 1 ? 1 : 0, k)
    const n = this.level,
      w = this.warm
    const u = this.u
    u.night.value = n
    u.clockT.value = t
    u.dusk.value = w
    u.air.value = this.desert ? 0.000605 - n * 0.000135 : this.relief ? 0.000455 : 0.000545
    u.haze.value
      .set(this.desert ? 0.991 : 0.779, this.desert ? 0.924 : 0.846, this.desert ? 0.82 : 0.921)
      .lerp(v(0.988, 0.787, 0.63), w)
      .lerp(v(0.134, 0.206, 0.352), n)
    const fog = this.scene.fog as T.FogExp2
    fog.color.setRGB(...u.haze.value.toArray(), T.SRGBColorSpace)
    fog.density = this.desert ? 0.00083 : this.relief ? 0.000567 : 0.000704
    u.sunshine.value.set(0.52 - w * 0.939, 0.839 - w * 0.605, 0.484 - w * 1.356).normalize()
    this.sky.position.copy(cam.position)
    const radius = this.indoors
      ? 18
      : cam.position.y > 50
        ? Math.min(600, Math.ceil(cam.position.y / 45) * 124)
        : cam.position.y > 13
          ? 150
          : 75
    const sx = this.sun.shadow
    if (sx.camera.right !== radius) {
      Object.assign(sx.camera, { left: -radius, right: radius, bottom: -radius, top: radius })
      sx.normalBias = radius > 200 ? 0.23 : 0.033
      sx.camera.updateProjectionMatrix()
      sx.needsUpdate = true
    }
    const x = Math.round(center.x / 3) * 3,
      z = Math.round(center.z / 3) * 3
    this.sun.position.set(x, center.y, z).addScaledVector(u.sunshine.value, 540)
    this.sun.target.position.set(x, center.y, z)
    this.sun.target.updateMatrixWorld()
    this.sun.color.set(0xffefd5).lerp(new T.Color(0xffae71), w).lerp(new T.Color(0x9cb8ff), n)
    this.sun.intensity = 2.39 - n * 1.87 + w * 0.34
    this.hemi.color
      .set(0xc9e6ff)
      .lerp(new T.Color(0xffd2ba), w * 0.59)
      .lerp(new T.Color(0x92b0ff), n * 0.86)
    this.hemi.groundColor.set(0xffe4c4).lerp(new T.Color(0xdab2ed), n)
    this.hemi.intensity = (this.indoors ? 2.61 : 1.84) - n * (this.indoors ? 0.5 : 1.04)
    this.rim.intensity = clamp(0.441 - 0.282 * n, 0.1, 0.9)
  }
}
