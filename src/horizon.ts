import * as T from 'three'
import { expand, type Relief } from './relief'
import { Surfaces, makeMesh } from './kit'
import { distantGroves } from './distant-groves'
import { type Point, type District, extent, random } from './geo'
import { clamp, dist, interpolate } from './space'
import { materialMap } from './materials'
import type { Weather } from './sky'

type Raise = (poly: Point[], height: number, style: number, seed: number, base?: number) => void
export function horizon(scene: T.Group, sky: Weather, r: Relief, fill: Raise, map: District) {
  distantGroves(scene, r, sky, map)
  const ridge = new Surfaces(),
    strips = new Surfaces(),
    lakes = new Surfaces()
  const { step, radius } = r.dem,
    n = r.size
  const rand = random(81232)
  const color = new T.Color(0x478451),
    low = new T.Color(0x709341),
    high = new T.Color(0x26703f)
  const paved = new T.Color(0xb7b5a7),
    asphalt = new T.Color(0x646870),
    ramp = new T.Color(0x828e96)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i - radius) * step,
        z = (j - radius) * step,
        k = j * n + i
      const h = r.heights[k]
      color
        .copy(low)
        .lerp(high, clamp(0.18 + h / 203 + rand() * 0.21, 0, 1))
        .lerp(paved, r.urban[k] * 0.98)
      color.multiplyScalar(0.74 + 0.32 * rand())
      ridge.vertex(x, h, z, [0, 1, 0], x, z, undefined, color)
      if (j && i) ridge.ids.push(k - n - 1, k - 1, k - n, k - n, k - 1, k)
    }
  const geom = ridge.build()
  geom.computeVertexNormals()
  const shader = new T.MeshLambertMaterial({
    map: materialMap('grass_ground', 0.153),
    vertexColors: true,
    side: T.DoubleSide,
  })
  shader.onBeforeCompile = (program) => {
    program.fragmentShader = program.fragmentShader.replace(
      '#include <map_fragment>',
      `
   vec3 turf=texture2D(map,vMapUv).rgb;
   float veg=smoothstep(.01,.105,vColor.g-vColor.r);
   float grain=texture2D(map,vMapUv*.04).g;
   vec3 woodland=vec3(.94,1.05,1.03)*(.74+grain*1.34);
   vec3 urban=vec3(1.19,1.12,1.1)*(.81+grain*.76);
   vec3 detail=turf*vec3(1.15,1.85,1.11)*4.2;
   float strength=1.-smoothstep(41.,529.,length(vViewPosition));
   diffuseColor.rgb*=mix(mix(urban,woodland,veg),detail,strength*.68);
  `,
    )
  }
  makeMesh(scene, geom, shader, false, true).layers.enable(2)
  for (const [id, h, , category, ...p] of r.context.structures) {
    const pts = expand(p),
      { x, z } = extent(pts)
    let lo = r.height(x, z),
      hi = lo
    for (const [u, v] of pts) {
      const y = r.height(u, v)
      lo = Math.min(lo, y)
      hi = Math.max(hi, y)
    }
    fill(pts, hi + h, category, 8 * random(id + 55)(), lo - 1.8)
  }
  const stroke = (a: Point, b: Point, w: number, bridge: boolean) => {
    const l = dist(a, b)
    if (l < 1) return
    const half = clamp(w, 0.8, 37) * 0.54
    const dX = ((b[1] - a[1]) / l) * half,
      dZ = (-(b[0] - a[0]) / l) * half
    const m = Math.ceil(l / 13),
      d = bridge ? 2.65 : 0.54
    for (let i = 0; i <= m; i++) {
      const [x, z] = interpolate(a, b, i / m)
      const k = strips.vertex(
        x + dX,
        r.height(x + dX, z + dZ) + d,
        z + dZ,
        [0, 1, 0],
        i,
        0,
        undefined,
        bridge ? ramp : asphalt,
      )
      strips.vertex(
        x - dX,
        r.height(x - dX, z - dZ) + d,
        z - dZ,
        [0, 1, 0],
        i,
        1,
        undefined,
        bridge ? ramp : asphalt,
      )
      if (i) strips.ids.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  for (const [, w, h, ...p] of r.context.roads) {
    const pts = expand(p)
    for (let k = 1; k < pts.length; k++) stroke(pts[k - 1], pts[k], w, !!h)
  }
  const street = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  makeMesh(scene, strips.build(), street, false, false).layers.enable(2)
  for (const [, ...p] of r.context.water) {
    const pts = expand(p)
    const elevations = pts.map(([x, z]) => r.height(x, z)).sort((a, b) => a - b)
    lakes.horizontal(pts, elevations[Math.floor(elevations.length * 0.68)] + 0.37, 0x55949f)
  }
  makeMesh(scene, lakes.build(), street, false, false).layers.enable(2)
}
