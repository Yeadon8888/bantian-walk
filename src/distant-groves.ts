import * as T from 'three'
import { expand, type Relief } from './relief'
import { type Point, type District, random, extent } from './geo'
import { dist, interpolate, inside } from './space'
import { texture } from './kit'
import { common, type Weather } from './sky'

/** A light layer of small projected crowns for slopes beyond the walking boundary. */
export function distantGroves(scene: T.Group, r: Relief, sky: Weather, core: District) {
  const step = 8,
    cells = 760,
    span = (cells * step) / 2
  const mask = new Uint8Array(cells * cells)
  const index = (x: number, z: number) =>
    Math.floor((z + span) / step) * cells + Math.floor((x + span) / step)
  const stamp = (x: number, z: number, w: number, d: number) => {
    const m = Math.min(cells, Math.ceil((x + span + w) / step))
    const n = Math.min(cells, Math.ceil((z + span + d) / step))
    const i = Math.max(0, Math.floor((x + span - w) / step))
    if (i >= m) return
    for (let j = Math.max(0, Math.floor((z + span - d) / step)); j < n; j++)
      mask.fill(1, j * cells + i, j * cells + m)
  }
  for (const row of r.context.structures) {
    const box = extent(expand(row.slice(4)))
    stamp(box.x, box.z, box.w * 0.5 + 2, box.d * 0.5 + 2)
  }
  for (const [, w, , ...line] of r.context.roads) {
    const points = expand(line)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        n = Math.ceil(dist(a, b) / step)
      for (let j = 0; j < n; j++) stamp(...interpolate(a, b, j / n), w * 0.5 + 3, w * 0.5 + 3)
    }
  }
  const water = (pts: Point[]) => {
    const { x0, x1, z0, z1 } = extent(pts)
    for (let z = Math.max(-span, z0); z <= Math.min(span, z1); z += step)
      for (let x = Math.max(-span, x0); x <= Math.min(span, x1); x += step)
        if (inside(x, z, pts)) stamp(x, z, 6, 6)
  }
  for (const polygon of r.context.water) water(expand(polygon.slice(1)))
  for (const f of core.ways) if (f.t.natural === 'water') water(f.pts)
  const random01 = random(132988)
  const crown = texture(
    128,
    128,
    (g) => {
      g.fillStyle = '#392f29'
      g.fillRect(62, 80, 4, 47)
      for (let j = 0; j < 158; j++) {
        const t = random01() * Math.PI * 2
        const rad = Math.sqrt(random01())
        const x = 64 + Math.cos(t) * 48 * rad,
          y = 56 + Math.sin(t) * 41 * rad
        const s = 6 + random01() * 7
        const val = (1 - y / 118) * 0.66 + 0.29 + random01() * 0.31
        const color = Math.round(val * 235)
        g.beginPath()
        g.arc(x, y, s, 0, Math.PI * 2)
        g.fillStyle = 'rgb(' + color + ',' + color + ',' + color + ')'
        g.fill()
      }
    },
    false,
  )
  const mat = new T.ShaderMaterial({
    uniforms: { ...sky.u, crown: { value: crown } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 hue;varying vec2 st;varying float d;
  void main(){
   vec3 p=instanceMatrix[3].xyz;
   float h=instanceMatrix[0].x;
   vec4 center=modelViewMatrix*vec4(p+vec3(0.,h*.36,0.),1.);
   d=length(center.xyz);
   center.xy+=vec2(position.x*h*1.28,position.y*h);
   hue=instanceColor;
   st=uv;
   gl_Position=projectionMatrix*center;
  }`,
    fragmentShader:
      common +
      `
   uniform sampler2D crown;
   varying vec3 hue;varying vec2 st;varying float d;
   void main(){
    vec4 forest=texture2D(crown,st);
    if(forest.a<.33)discard;
    vec3 c=sRGBTransferOETF(vec4(hue,1.)).rgb*(.45+.74*forest.r);
    c*=1.-.28*dusk-.69*night;
    gl_FragColor=outputColor(mix(c,haze,distanceFog(d)));
   }`,
  })
  const count = 26100,
    mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, count)
  const matrix = new T.Matrix4()
  const palette = [0x1a5839, 0x276d48, 0x548441, 0x387f45, 0x286c46, 0x687f31, 0x496b36, 0x3a7642].map(
    (c) => new T.Color(c),
  )
  let k = 0
  for (let i = 0; i < 6140 && k < count; i++) {
    const cx = (random01() * 2 - 1) * (span - 102),
      cz = (random01() * 2 - 1) * (span - 102)
    if (Math.hypot(cx, cz) > 2980 || (Math.abs(cx) < 911 && Math.abs(cz) < 696)) continue
    const h = r.height(cx, cz)
    const n = h > 32 ? 18 : 6 + Math.floor(random01() * 5)
    for (let j = 0; j < n && k < count; j++) {
      const x = cx + (random01() - 0.5) * 172,
        z = cz + (random01() - 0.5) * 172
      if (mask[index(x, z)] || (Math.abs(x) < 1001 && Math.abs(z) < 780)) continue
      const size = (h > 26 ? 16 : 8) + random01() * (h > 26 ? 23 : 12)
      const y = r.height(x, z)
      mesh.setMatrixAt(k, matrix.makeScale(size, size, size).setPosition(x, y, z))
      mesh.setColorAt(k++, palette[Math.floor(random01() * palette.length)])
    }
  }
  mesh.count = k
  mesh.computeBoundingSphere()
  mesh.name = '坡地林冠'
  scene.add(mesh)
}
