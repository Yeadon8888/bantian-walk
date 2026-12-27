import * as T from 'three'
import { Batch, makeMesh, Surfaces, ink, shine, tau, v, type V3 } from './kit'
import { glow, wash } from './lighting'
import { roofPoint, trunks } from './arcade-layout'
import { common, type Weather } from './sky'
import type { Garden } from './garden'

export const shows = ['流金', '碧海', '晚霞', '熄灯']
const pearl = 0xd1cebc,
  bronze = 0x815a46,
  brass = 0xcc9a65,
  lead = 0x404857,
  warm = 0xffdda0
/** Low double-curved lattice at the bases of the towers. Facets and ribs share parametric nodes. */
export function arcade(b: Batch, sky: Weather, garden: Garden) {
  const n = 48,
    m = 10
  const glass = new Surfaces()
  const panel = (i: number, j: number, h = 0) => roofPoint((2 * i) / n - 1, (2 * j) / m - 1, h)
  const beam = (a: V3, k: V3, r: number, c = pearl, cast = true) => b.bar(c, a, k, r, 'tube', shine, cast)
  const cap = (a: V3, k: V3, r: number, c = pearl, w = r) => b.bar(c, a, k, r, 'cube', shine, true, w)
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const A = panel(i, j)
      const u = v(...panel(i + 0.01, j)).sub(v(...A)),
        w = v(...panel(i, j + 0.01)).sub(v(...A))
      const norm = w.cross(u).normalize().toArray() as V3
      const k = glass.vertex(...A, norm, i, j)
      if (i && j) glass.ids.push(k - 1, k - m - 2, k, k - m - 2, k - m - 1, k)
      if (i < n) {
        const edge = j === 0 || j === m
        const r = edge ? 0.232 : j % 5 === 0 ? 0.156 : 0.068
        beam(panel(i, j, -0.096), panel(i + 1, j, -0.096), r, j % 5 === 0 ? pearl : lead)
        if (edge || j === 5) {
          beam(panel(i, j, -0.78), panel(i + 1, j, -0.78), 0.297)
          const h = i % 2 === 0 ? -0.13 : -0.78
          beam(panel(i, j, h), panel(i + 1, j, -0.91 - h), 0.123, brass)
        }
        if (edge) {
          beam(panel(i, j, -0.988), panel(i + 1, j, -0.988), 0.12, bronze)
          beam(panel(i, j, -0.982), panel(i + 1, j, -0.982), 0.071, warm, false)
          b.bar(warm, panel(i, j, -1.042), panel(i + 1, j, -1.042), 0.056, 'tube', ink, false)
          if (!(i % 5)) glow(b, ...panel(i, j, -1.05), 2.86, 0xffbb78, 0.57)
        }
      }
      if (j < m) {
        const main = i % 4 === 0
        beam(panel(i, j, -0.105), panel(i, j + 1, -0.105), main ? 0.19 : 0.107, main ? pearl : lead)
        if (main) {
          beam(panel(i, j, -0.798), panel(i, j + 1, -0.798), 0.187)
          const h = j % 2 === 0 ? -0.12 : -0.78
          beam(panel(i, j, h), panel(i, j + 1, -0.9 - h), 0.121, pearl)
        }
        if (i < n && (j < 2 || j >= m - 2 || i % 4 === 1 || i % 4 === 2)) {
          const h = (i + j) % 2 === 0 ? 1 : 0
          beam(panel(i, j + h, -0.053), panel(i + 1, j + 1 - h, -0.053), 0.059, pearl, false)
        }
        if (i % 4 === 0 && j % 2 === 1) {
          const [x, y, z] = panel(i, j)
          b.post(lead, x, y - 0.94, z, 0.182, 0.29)
          b.post(warm, x, y - 1.09, z, 0.142, 0.056, ink, false)
          glow(b, x, y - 1.12, z, 3.73, 0xffdb9b, 0.7)
          wash(b, x, z, 7.25, 0xffc172, 0.18)
        }
      }
    }
  }
  const lightMode = { value: 3 }
  const mat = new T.ShaderMaterial({
    uniforms: { ...sky.u, lightMode },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `varying vec3 wp; varying vec3 wn; varying vec2 st;
  void main(){wp=position;wn=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:
      common +
      `
   varying vec3 wp; varying vec3 wn; varying vec2 st;
   uniform samplerCube cityView;
   uniform float lightMode;
   void main(){
    vec3 view=normalize(cameraPosition-wp);
    vec3 n=normalize(wn);
    float f=pow(1.-abs(dot(n,view)),2.);
    vec3 r=reflect(-view,n);
    vec3 reflected=sRGBTransferOETF(textureCube(cityView,r)).rgb;
    float tone=hash(floor(st));
    vec3 tint=mix(vec3(.41,.71,.79),vec3(.65,.76,.81),tone)*(1.-.53*night);
    vec3 c=mix(tint,reflected,.45+.34*f);
    c+=vec3(.47,.38,.28)*pow(sat(dot(r,sunshine)),48.);
    float d=length(wp-cameraPosition);
    gl_FragColor=outputColor(mix(c,haze,distanceFog(d)));
    gl_FragColor.a=.214+.48*f+.082*tone;
    if(lightMode<2.5){
     float tick=clockT*2.;
     float radial=abs(st.x-24.);
     float wave=cos(.71*radial+st.y*.59-tick);
     float h=.5+.5*sin(tick-st.x*.56+2.82*sin(st.y*.484));
     vec3 a=lightMode<.5?vec3(1.,.71,.094):(lightMode<1.5?vec3(0.,.84,1.):vec3(1.,.075,.39));
     vec3 b=lightMode<.5?vec3(1.,.33,.092):(lightMode<1.5?vec3(.12,.12,.97):vec3(.591,.17,.94));
     vec3 show=mix(a,b,.5+.5*wave);
     vec2 cell=fract(st*4.)-.5;
     float dots=1.-smoothstep(.044,.21,length(cell));
     float crest=pow(max(0.,h),3.)+pow(max(0.,wave),8.);
     float mask=.11+.31*h+.21*wave*wave;
     float factor=mix(.72,1.,night);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,show,.58+.27*h);
     gl_FragColor.rgb+=vec3(1.,.91,.73)*dots*crest*factor;
     gl_FragColor.a=min(1.,gl_FragColor.a+mask+.41*dots*crest);
    }
   }`,
  })
  mat.forceSinglePass = true
  makeMesh(b.parent, glass.build(), mat, false, false).name = '双曲玻璃雨廊'
  for (const u of trunks) {
    const [x, , z] = roofPoint(u, 0)
    for (const [r, h, H, c] of [
      [1.68, 0.205, 0.395, lead],
      [1.54, 0.47, 0.21, pearl],
      [1.46, 0.599, 0.16, 0x448045],
      [1.636, 0.36, 0.035, warm],
      [0.698, 1, 0.814, brass],
      [0.548, 3.34, 4.62, pearl],
    ]) {
      b.shape('disc', c, x, h, z, 2 * r, H, 2 * r, 0, 0, 0, c === warm ? ink : shine)
    }
    for (let k = 0; k < 12; k++) {
      const angle = (k * tau) / 12,
        a = x + 1.065 * Math.cos(angle),
        d = z + 1.065 * Math.sin(angle)
      garden.grove.plant(2, a, 0.65, d, angle, 1, 0.81, 0.99, k % 2 ? 0x5c8434 : 0x3e7442)
      if (k % 3) garden.grove.plant(2, a + 0.068, 0.811, d, angle, 0.9, 0.54, 0.92, 0xee5946)
      const start: V3 = [x + 0.48 * Math.cos(angle), 1.31, z + 0.48 * Math.sin(angle)]
      const end: V3 = [start[0], 5.14, start[2]]
      cap(start, end, 0.085, bronze)
    }
    for (let j = -1; j <= 1; j += 2) {
      const mid: V3 = [x + j * 1.019, 7.51, z - 0.33 * j]
      beam([x, 4.75, z], mid, 0.539)
      for (const side of [-1, 1]) {
        const target = roofPoint(u + j * 0.135, 0.714 * side, -0.52)
        beam(mid, target, 0.384)
        const a = roofPoint(u + j * 0.135, 0.714 * side, -0.58)
        b.ball(brass, ...a, 0.472, 0.472, 0.472, shine)
      }
    }
    b.ao(x, z, 7.53)
    b.ao(x, z, 29, 19, 0.069)
    wash(b, x, z, 6.74, 0xffb258, 0.37)
  }
  // Brass compass under the open sky, opposite the illuminated glass.
  for (const [r, c, y] of [
    [2.26, lead, 0.022],
    [2.184, brass, 0.031],
    [2.127, 0x5f7379, 0.039],
    [1.566, brass, 0.046],
    [1.503, 0xb9aa8b, 0.052],
  ]) {
    b.shape('disc', c, 0, y, 15.64, r * 2, 0.011, r * 2, 0, 0, 0, shine, false)
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40,
      principal = i % 5 === 0
    b.box(
      principal ? warm : pearl,
      1.83 * Math.sin(a),
      0.059,
      15.64 + 1.83 * Math.cos(a),
      principal ? 0.18 : 0.051,
      0.012,
      principal ? 0.4 : 0.169,
      a,
      principal ? ink : shine,
      false,
    )
    if (principal) {
      b.shape(
        'leaf',
        i % 10 ? bronze : brass,
        0.83 * Math.sin(a),
        0.069,
        15.64 + 0.83 * Math.cos(a),
        0.49,
        0.042,
        1.31,
        0,
        a,
        0,
        shine,
        false,
      )
      glow(b, 1.83 * Math.sin(a), 0.093, 15.64 + 1.83 * Math.cos(a), 1.63, 0xffd268, 0.55)
    }
  }
  return lightMode
}
