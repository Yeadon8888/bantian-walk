import * as T from 'three'
import { type Batch } from './kit'
import { type Weather } from './sky'

/** Bloom confined to each luminous element. Two instanced passes handle all lamps. */
type Light = { x: number; y: number; z: number; size: number; color: number; power: number }
const lamps = new WeakMap<Batch, { glows: Light[]; pools: Light[] }>()
function registry(b: Batch) {
  if (!lamps.has(b)) lamps.set(b, { glows: [], pools: [] })
  return lamps.get(b)!
}
export function glow(
  b: Batch,
  x: number,
  y: number,
  z: number,
  size: number,
  color = 0xffbd63,
  power = 0.62,
) {
  registry(b).glows.push({ x, y, z, size, color, power })
}
export function wash(
  b: Batch,
  x: number,
  z: number,
  size: number,
  color = 0xffbf76,
  power = 0.23,
  y = 0.092,
) {
  registry(b).pools.push({ x, y, z, size, color, power })
}
export function buildLights(b: Batch, sky: Weather) {
  const { glows, pools } = registry(b)
  const build = (seeds: Light[], onGround: boolean) => {
    if (!seeds.length) return
    const mat = new T.ShaderMaterial({
      uniforms: { night: sky.u.night, dusk: sky.u.dusk, range: { value: sky.desert ? 1250 : 435 } },
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
    varying vec2 uv0;
    varying vec3 hue;
    varying float fade;
    uniform float night;
    uniform float dusk;
    uniform float range;
    void main(){
      uv0=uv-.5;
      hue=instanceColor;
      vec4 center=modelViewMatrix*instanceMatrix[3];
      float sz=instanceMatrix[0].x;
      fade=(night+.31*dusk)*instanceMatrix[1].y*(1.-smoothstep(135.,range,-center.z));
      ${onGround ? 'center.xyz+=mat3(modelViewMatrix)*vec3(uv0.x,0.,-uv0.y)*sz;' : 'center.xy+=uv0*(sz + max(0.,-center.z)*.006);center.z+=min(sz*.13,.37);'}
      gl_Position=projectionMatrix*center;
    }
    `,
      fragmentShader: `
     varying vec2 uv0;
     varying vec3 hue;
     varying float fade;
     void main(){
       float r=length(uv0)*2.;
       float f=pow(max(1.-r,0.),2.);
       ${onGround ? 'f*=.85+r;' : 'f*=.45+1.33*exp(-r*7.);'}
       gl_FragColor=vec4(hue,fade*f);
       #include <colorspace_fragment>
     }
    `,
    })
    mat.forceSinglePass = true
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(), mat, seeds.length)
    for (const [i, l] of seeds.entries()) {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(l.size, l.power, 1).setPosition(l.x, l.y, l.z))
      mesh.setColorAt(i, new T.Color(l.color))
    }
    mesh.renderOrder = onGround ? 4 : 6
    mesh.name = onGround ? '夜间光斑' : '灯晕'
    b.parent.add(mesh)
  }
  build(glows, false)
  build(pools, true)
  lamps.delete(b)
}
