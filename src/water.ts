import * as T from 'three'
import { type Weather, common } from './sky'
import { makeMesh, v, up, Surfaces } from './kit'
import { ring } from './space'
import { pools } from './waterside'
import { type Point, extent } from './geo'

/** One obliquely clipped reflection pass is shared by the reservoir and the shallow basins. */
export class Water {
  private target = new T.WebGLRenderTarget(768, 512, { depthBuffer: true, colorSpace: T.SRGBColorSpace })
  private mirror = new T.PerspectiveCamera()
  private surfaces = new Surfaces()
  private boxes: T.Box3[] = []
  private screen = new T.Matrix4()
  private ready = { value: 0 }
  private capture = new T.Matrix4()
  private viewVolume = new T.Frustum()
  private prev = v(-3000, 0, 0)
  private dir = v()
  private oldTime = -100
  private frame?: T.Mesh
  private q = new T.Vector4()
  pin = false
  constructor(public env: Weather) {}
  add(poly: Point[], y = 0.036) {
    this.surfaces.horizontal(poly, y, 0xffffff)
    const { x0, x1, z0, z1 } = extent(poly)
    this.boxes.push(new T.Box3(v(x0, -0.15, z0), v(x1, 0.17, z1)))
  }
  build(city: T.Group, bt: boolean) {
    if (bt) {
      for (const p of pools()) this.add(p, 0.082)
      this.add(ring(0, 74, 4.06, 4.06, 96), 0.138)
    }
    if (this.surfaces.pos.length) {
      const mat = new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: {
          ...this.env.u,
          mirrorMap: { value: this.target.texture },
          projector: { value: this.capture },
          useReflection: this.ready,
        },
        vertexShader: `uniform mat4 projector; varying vec4 lookup; varying vec3 p;
     void main(){
      p=position;
      lookup=projector*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
        fragmentShader:
          common +
          `
    varying vec3 p;varying vec4 lookup;uniform sampler2D mirrorMap;uniform float useReflection;
    vec2 waves(vec2 p){
     vec2 a=vec2(clockT*.39,clockT*.27);
     float x=value(p*vec2(.86,2.1)-a)+.36*value(p.yx*vec2(2.86,5.1)+a*1.81);
     float y=value(p*vec2(1.2,3.4)+a*1.12)+.39*value(p*vec2(2.4,8.76)-a*1.92);
     return vec2(x-.68,y-.695);
    }
    void main(){
     vec3 v=normalize(cameraPosition-p);
     float d=length(cameraPosition-p);
     float sea=1.-step(.06,p.y);
     float k=1.-smoothstep(44.,194.,d);
     vec2 w=waves(p.xz*mix(1.91,1.24,sea));
     vec2 n=w+.335*waves(p.xz*6.53)*k;
     vec3 normal=normalize(vec3(n.x*.195,1.,n.y*.183));
     vec3 R=reflect(-v,normal);
     vec3 image=skyColor(R);
     float fres=1.-sat(dot(v,normal));
     float gloss=.411+.56*pow(fres,1.39);
     vec2 uv=lookup.xy/max(.0001,lookup.w)*.5+.5;
     if(useReflection>0.&&lookup.w>0.){
      vec2 ripple=n*vec2(.015,.044)*(.26+k*.74)*(.54+sea*.27);
      vec2 at=uv+ripple;
      float edge=min(min(at.x,at.y),min(1.-at.x,1.-at.y));
      vec3 refl=sRGBTransferOETF(texture2D(mirrorMap,clamp(at,vec2(.002),vec2(.998)))).rgb;
      image=mix(image,refl,smoothstep(.0,.03,edge)*useReflection);
     }
     vec3 floorColor=mix(vec3(.091,.442,.48),vec3(.06,.382,.418),sea);
     floorColor*=.78+value(p.xz*.24)*.36+n.y*.23;
     floorColor+=vec3(.09,.149,.147)*k*pow(sat(abs(w.y)*2.),2.);
     if(p.y>.109){
      float dStar=length(p.xz-vec2(0.,74.));
      float cell=abs(fract((dStar+(n.x+.5)*.064)*6.3)-.5);
      floorColor+=vec3(.1,.215,.15)*(.76+.21*smoothstep(.4,.48,cell));
      floorColor+=vec3(.14,.31,.29)*smoothstep(.79,1.,cos(dStar*8.-clockT*3.4+3.4*n.y))*(.48+night);
     }
     floorColor*=1.-.72*night;
     vec3 c=mix(floorColor,image*vec3(.88,.945,.942),gloss);
     c+=vec3(.94,.717,.45)*pow(sat(dot(R,sunshine)),420.)*(1.-night);
     c+=vec3(1.,.813,.532)*pow(sat(dot(R,sunshine)),39.)*.166*(1.-night);
     float glint=pow(sat(.35+n.y+n.x*.39),12.)*k;
     c+=vec3(1.,1.,.91)*glint*.21*(1.-night);
     gl_FragColor=outputColor(mix(c,haze,distanceFog(d)));
    }`,
      })
      this.frame = makeMesh(city, this.surfaces.build(), mat, false, false)
      this.frame.name = '倒影与水波'
    }
  }
  update(camera: T.PerspectiveCamera, t: number, quality = 1, force = false) {
    if (!this.frame) return
    camera.updateMatrixWorld()
    this.screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.viewVolume.setFromProjectionMatrix(this.screen)
    const p = camera.position
    const near = Math.min(
      ...this.boxes.map((b) => (this.viewVolume.intersectsBox(b) ? b.distanceToPoint(p) : 1e5)),
    )
    this.frame.visible = near < 5000
    if (!this.frame.visible || near > 195 * quality || p.y > 134 * quality || quality <= 0) {
      this.ready.value = 0
      return
    }
    const dir = camera.getWorldDirection(v())
    if (!force && this.ready.value) {
      const moving = dir.dot(this.dir) < 0.9998 || this.prev.distanceToSquared(p) > 0.018
      const period = moving ? 0.024 : t - this.oldTime < 0.01 ? 0.11 : 0.19
      if (t - this.oldTime < period / quality) return
    }
    const { renderer: r, scene } = this.env
    const c = this.mirror,
      project = c.projectionMatrix
    const y = 0.069
    c.position.copy(p)
    c.position.y = y * 2 - p.y
    c.up.copy(up).applyQuaternion(camera.quaternion).reflect(up)
    c.lookAt(c.position.clone().add(dir.clone().reflect(up)))
    c.near = camera.near
    c.far = camera.far
    c.fov = camera.fov + 5
    c.aspect = camera.aspect
    c.updateMatrixWorld()
    c.updateProjectionMatrix()
    this.capture.multiplyMatrices(project, c.matrixWorldInverse)
    const plane = new T.Plane(up.clone(), -0.085).applyMatrix4(c.matrixWorldInverse)
    const clip = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const e = project.elements
    this.q.set(Math.sign(clip.x) / e[0], Math.sign(clip.y) / e[5], -1, (1 + e[10]) / e[14])
    clip.multiplyScalar(2 / clip.dot(this.q))
    e[2] = clip.x
    e[6] = clip.y
    e[10] = 1 + clip.z - 0.00001
    e[14] = clip.w
    const prev = r.getRenderTarget(),
      auto = r.shadowMap.autoUpdate,
      needs = r.shadowMap.needsUpdate
    const width = quality >= 1 ? 832 : 480
    this.target.setSize(width, Math.max(334, Math.min(800, Math.round(width / c.aspect))))
    this.frame.visible = false
    r.shadowMap.autoUpdate = false
    r.shadowMap.needsUpdate = false
    try {
      r.setRenderTarget(this.target)
      r.render(scene, c)
    } finally {
      r.setRenderTarget(prev)
      r.shadowMap.autoUpdate = auto
      r.shadowMap.needsUpdate = needs
      this.frame.visible = true
    }
    this.prev.copy(p)
    this.dir.copy(dir)
    this.ready.value = 1
    this.oldTime = t
  }
}
