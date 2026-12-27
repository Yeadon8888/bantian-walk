import { inDeck } from './shore'
import * as T from 'three'
import {
  type Point,
  type District,
  type Feature,
  random,
  roadWidth,
  extent,
  galaxyTowers,
  frame,
  origin,
} from './geo'
import { Batch, tau } from './kit'
import { Space, dist, closest, mix } from './space'
import { offset } from './ground'

import { Grove } from './foliage'
const leafTints = [
  0x66963c, 0x407e43, 0x8aa73e, 0x536e2d, 0x737f34, 0x428344, 0x638c39, 0x729646, 0x5c8531,
]
export class Garden {
  grove: Grove
  rand = random(589210)
  onRoad: (x: number, z: number) => boolean = () => false
  taken: Point[] = []
  seats: [number, number, number][] = []
  lights: Point[] = []
  constructor(
    public b: Batch,
    public s: Space,
  ) {
    this.grove = new Grove(b.parent)
  }
  palm(x: number, z: number, H = 8) {
    const { b, s, rand: r } = this
    if (s.hit(x, z, 0.78)) return
    const y = H * (r() * 0.28 + 0.84),
      angle = r() * tau
    this.taken.push([x, z])
    s.circle(x, z, 0.26, y, '棕榈树')
    const sc = 0.83 + r() * 0.38
    this.grove.plant(1, x, 0, z, angle, sc, y / 7.6, sc, leafTints[r() > 0.47 ? 1 : 5])
    b.ao(x, z, 5)
  }
  tree(x: number, z: number, H = 6, tone = -1, solid = true) {
    const { b, rand: r, s } = this
    if (s.hit(x, z, 0.6)) return
    if (solid) s.circle(x, z, H * 0.034, H, '行道树')
    this.taken.push([x, z])
    const h = H * (0.95 + r() * 0.24),
      wide = (h * (0.91 + 0.21 * r())) / 7
    this.grove.plant(
      0,
      x,
      0,
      z,
      r() * tau,
      wide,
      h / 7,
      wide,
      leafTints[tone < 0 ? Math.floor(r() * leafTints.length) : tone],
      tone === 3 ? 0xfa4924 : tone === 4 ? 0xff9923 : undefined,
    )
    b.ao(x, z, h * 1.45, h * 1.45)
  }
  bed(x: number, z: number, w: number, d: number, flowers = false, solid = true) {
    const { b, rand: r } = this
    if (solid) this.s.block(x, z, w, d, 0.7, '花坛')
    b.box(0xd3ccbc, x, 0.283, z, w, 0.56, d)
    b.box(0xe9e1cc, x, 0.521, z, w + 0.15, 0.095, d + 0.15)
    b.box(0x33743d, x, 0.605, z, w - 0.27, 0.16, d - 0.27)
    b.ao(x, z, w * 1.78, d * 1.76)
    const n = Math.max(1, Math.ceil(Math.max(w, d) / 0.96))
    for (let i = 0; i < n; i++) {
      const v = (i + 0.5) / n - 0.5
      const xx = x + (w > d ? v * (w - 0.44) : 0),
        zz = z + (d >= w ? v * (d - 0.44) : 0)
      const a = 0.81 + r() * 0.27
      this.grove.plant(2, xx, 0.63, zz, tau * r(), 1.15, a, 1.22, leafTints[Math.floor(r() * 3)])
      if (flowers)
        this.grove.plant(
          2,
          xx,
          0.676 + a * 0.28,
          zz,
          tau * r(),
          0.85,
          0.75 * a,
          0.93,
          [0xe94353, 0xb62849, 0xf06424, 0xce435b][i % 4],
        )
    }
  }
  border(x: number, z: number, n: number, k: number, step = 10) {
    for (let i = 0; i < n; i++) {
      const xx = x,
        zz = z + i * step
      this.b.box(0xbcb3a5, xx, 0.087, zz, 2.44, 0.16, 2.44)
      this.b.box(0x859f54, xx, 0.18, zz, 2.18, 0.045, 2.18)
      if (k === 0) this.palm(xx, zz, 7.2)
      else this.tree(xx, zz, k === 1 ? 6.9 : 5.3, k === 1 ? -1 : 3)
    }
  }
}
function nearbyRoads(ways: Feature[]) {
  const bins = new Map<string, [Point, Point, number][]>()
  const key = (x: number, z: number) => Math.floor(x / 45) + ':' + Math.floor(z / 45)
  for (const f of ways) {
    const w = roadWidth(f.t) / 2 + 1.3
    for (let i = 0; i < f.pts.length - 1; i++) {
      const a = f.pts[i],
        b = f.pts[i + 1]
      const area = extent([a, b])
      if (area.w + area.d > 4200) continue
      for (let x = area.x0 - w; x < area.x1 + w + 45; x += 45)
        for (let z = area.z0 - w; z < area.z1 + w + 45; z += 45) {
          const k = key(x, z)
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k)!.push([a, b, w])
        }
    }
  }
  return (x: number, z: number) =>
    (bins.get(key(x, z)) || []).some(([a, b, w]) => dist([x, z], closest(x, z, a, b)) < w)
}
export function gardens(
  scene: T.Group,
  b: Batch,
  s: Space,
  map: District,
  bt: boolean,
  roads: Feature[],
  custom = false,
) {
  const garden = new Garden(b, s),
    r = garden.rand
  const onRoad = (garden.onRoad = nearbyRoads(
    custom ? map.ways.filter((w) => roadWidth(w.t) > 0) : roads,
  ))
  if (bt) {
    for (const dir of [-1, 1]) {
      garden.border(17.37 * dir, 99, 10, 0, 11.8)
      garden.border(16.8 * dir, 14, 5, 1, 10.5)
      for (const z of [99, 129, 158, 188]) garden.bed(11.93 * dir, z, 1.48, 8.5, true)
      for (const z of [108, 134, 161, 194]) garden.bed(26 * dir, z, 1.75, 13.2)
      garden.bed(50 * dir, 59, 36, 1.85, true)
      garden.bed(50 * dir, 72.8, 36, 1.85, true)
      for (let i = 0; i < 4; i++) garden.tree(dir * (34 + i * 10), 66, 6.4, i === 2 ? 3 : i % 3)
      for (let i = 0; i < 6; i++) garden.tree(dir * (37 + i * 10.5), -49, 7.8, i === 4 ? 4 : -1)
      for (let j = 0; j < 3; j++) garden.tree(dir * 108, 14 + j * 17, 8.8, j === 1 ? 4 : -1)
      for (let j = 0; j < 4; j++) {
        garden.bed(dir * (32 + j * 18), 46, 9, 1.7, true)
        garden.palm(dir * (36 + j * 17.5), 49, 8.6)
      }
    }
    for (const i of [-166, -136]) {
      for (let j = 0; j < 22; j++) {
        const z = -60 + j * 13.6
        if ((z > 94 && z < 121) || (z > -3 && z < 15) || s.hit(i, z, 1)) continue
        garden.tree(i, z, 6.5, j % 7 === 1 ? 3 : -1)
      }
    }
    garden.border(-37, 106, 6, 2, 10)
    garden.border(39, 143, 6, 1, 11)
    for (const z of [92, -31])
      for (let x = -124; x < 130; x += 13)
        if (Math.abs(x) > 27 && !s.hit(x, z, 1.3)) garden.tree(x, z, 7.7, x > 80 ? 4 : -1)
    for (let x = -127; x <= 103; x += 12)
      if (Math.abs(x) > 15 && Math.abs(x + 84) > 7) garden.palm(x, 208, 7.6)
    for (let i = 0; i <= 4; i++) garden.tree(-116 + i * 13.5, 198, 6, i % 2 === 0 ? 3 : 0)
    for (const [x, z] of [
      [-118, 72],
      [-112, 123],
      [-201, 91],
      [-173, 126],
      [138, 256],
      [151, 309],
      [147, 318],
      [182, 263],
      [161, 278],
      [169, 266],
      [-96, 218],
      [-177, 59],
    ]) {
      garden.tree(x, z, 6.1, r() < 0.5 ? 4 : 2)
    }
    for (let i = 0; i < 24; i++) {
      const z = 277 + r() * 72,
        x = 132 + (345 - z) * 0.33 - r() * 14
      if (
        !onRoad(x, z) &&
        !inDeck(x, z, 5) &&
        dist([x, z], [169, 285]) > 4 &&
        dist([x, z], [163, 275]) > 4
      )
        garden.tree(x, z, 4.3 + r() * 3.5, i % 8 === 0 ? 3 : -1)
    }
  } else if (custom) {
    const clear = (x: number, z: number, r: number) =>
      Math.hypot(x, z) > r + 2 && !s.hit(x, z, r) && !onRoad(x, z)
    for (const n of map.nodes) {
      const [x, z] = n.pts[0]
      if (n.t.natural === 'tree' && clear(x, z, 1) && garden.taken.length < 420) garden.tree(x, z, 7)
    }
    if (galaxyTowers(map).every(Boolean)) {
      const [u, v] = frame(map.origin).project(origin)
      for (const side of [-1, 1]) {
        for (let j = 0; j < 18; j++) {
          const x = u + side * 16.9,
            z = v - 38 + j * 12.9
          if (!clear(x, z, 2.3)) continue
          b.box(0xbcb3a5, x, 0.084, z, 2.5, 0.16, 2.5)
          b.box(0x7b9146, x, 0.186, z, 2.28, 0.062, 2.28)
          if (j < 8) garden.tree(x, z, 8.6, j % 3 === 1 ? 3 : -1)
          else garden.palm(x, z, 10.7)
          if (j % 2 === 0 && clear(x - side * 3.3, z, 1)) garden.lights.push([x - side * 3.3, z])
          if (j % 2 && clear(x - side * 3.3, z, 2))
            garden.seats.push([x - side * 3.3, z, (-side * Math.PI) / 2])
          if (j % 2 && clear(x - side * 5, z - 6, 4.25)) garden.bed(x - side * 5, z - 6, 1.6, 7.8, true)
        }
        for (let j = 0; j < 6; j++)
          for (const dz of [-45, 46]) {
            const x = u + side * (31 + j * 13),
              z = v + dz
            if (clear(x, z, 1.4)) garden.tree(x, z, 7.2, j % 2 ? 3 : 0)
            if (clear(x, z + 4.8, 4.6)) garden.bed(x, z + 4.8, 8.15, 1.85, j % 3 === 1)
          }
      }
    }
    // Space street furniture along actual carriageways, leaving intersections free.
    for (const f of roads) {
      const w = roadWidth(f.t)
      if (w < 4.8) continue
      for (let i = 1; i < f.pts.length; i++) {
        const a = f.pts[i - 1],
          d = f.pts[i],
          len = dist(a, d)
        if (len < 10 || len > 2100 || garden.taken.length >= 720) continue
        for (let k = 0, u = 6; u < len - 3; u += 12.5, k++)
          for (const side of [-1, 1]) {
            const [x, z] = offset(a, d, side * (w / 2 + 2.26), u / len)
            if (Math.hypot(x, z) > 364 || !clear(x, z, 1.85)) continue
            if (k % 4 === 1 && garden.lights.length < 56) garden.lights.push([x, z])
            else if (k % 5 === 2) garden.palm(x, z, 7.3)
            else garden.tree(x, z, 6 + r() * 2.6, k % 4 === 0 ? 3 : -1)
          }
      }
    }
    // Low planted islands in otherwise empty forecourts. No geographic labels.
    for (let j = 0; j < 240; j++) {
      const x = (r() - 0.5) * 552,
        z = (r() - 0.5) * 552
      if (
        !clear(x, z, 8.7) ||
        [0, 1, 2, 3].some((i) => onRoad(x + Math.cos((i * tau) / 4) * 5, z + Math.sin((i * tau) / 4) * 5))
      )
        continue
      const dx = 5.3
      garden.tree(x - dx, z, 8 + 2 * r(), j % 3 === 0 ? 3 : 1)
      garden.tree(x + dx, z, 6 + 3 * r(), j % 3 === 0 ? 4 : 2)
      garden.bed(x, z, 7.6, 1.92, j % 2 === 0)
      if (j % 3 === 1 && garden.seats.length < 26) garden.seats.push([x, z + 1.6, 0])
      if (j % 3 === 2 && garden.lights.length < 65) garden.lights.push([x, z + 1.64])
    }
  } else {
    for (const f of roads) {
      if (roadWidth(f.t) < 6) continue
      for (let i = 0; i < f.pts.length - 1; i++) {
        const a = f.pts[i],
          c = f.pts[i + 1],
          l = dist(a, c)
        if (l < 17) continue
        for (let t = 8; t < l; t += 23) {
          const [x, z] = offset(a, c, roadWidth(f.t) / 2 + 2.6, t / l)
          if (Math.hypot(x, z) < 290 && !onRoad(x, z) && !s.hit(x, z, 1) && r() > 0.34)
            garden.palm(x, z, 6)
        }
      }
    }
  }
  // The perimeter is visual scenery, not a survey of individual trees.
  const far = new Batch(scene, 420)
  const [xmin, zmin, xmax, zmax] = map.bounds
  const farTree = (x: number, z: number, scale: number, road = true) => {
    if (
      (bt && inDeck(x, z, 6.6)) ||
      x < xmin ||
      z < zmin ||
      x > xmax ||
      z > zmax ||
      s.hit(x, z, 0.76) ||
      (road && onRoad(x, z))
    )
      return
    const h = scale * (0.73 + r() * 0.52),
      w = h * (0.63 + r() * 0.41)
    const dye = leafTints[Math.floor(r() * leafTints.length)]
    garden.grove.plant(
      0,
      x,
      0,
      z,
      tau * r(),
      w / 6.4,
      h / 7,
      w / 6.4,
      dye,
      r() < 0.076 ? 0xfa571e : undefined,
    )
    if (Math.abs(x) < 395 && Math.abs(z) < 378) s.circle(x, z, 0.189, h, '行道树')
    far.ao(x, z, w * 1.65, w * 1.73)
  }
  for (const f of roads) {
    const w = roadWidth(f.t)
    if (w < 5.3) continue
    for (let i = 0; i < f.pts.length - 1; i++) {
      const a = f.pts[i],
        c = f.pts[i + 1],
        l = dist(a, c)
      if (l > 4000) continue
      for (let u = 5; u < l - 4; u += bt ? 11.8 : 19.3)
        for (const side of [1, -1]) {
          const [x, z] = offset(a, c, side * (w / 2 + 2.35), u / l)
          if (bt ? x > -185 && x < 125 && z < 246 && z > -56 : Math.hypot(x, z) < (custom ? 361 : 245))
            continue
          if (!onRoad(x, z)) farTree(x, z, 6 + r() * 2.8, false)
        }
    }
  }
  for (let i = 0; i < (bt ? 5900 : custom ? 2400 : 800); i++) {
    const x = mix(xmin, xmax, r()),
      z = mix(zmin, zmax, r())
    if (bt ? x > -191 && x < 141 && z < 320 && z > -98 : Math.hypot(x, z) < (custom ? 68 : 140)) continue
    const thicket = bt && (x > 414 || x < -472 || z > 385 || z < -420)
    if (!thicket && r() < 0.44) continue
    farTree(x, z, (thicket ? 12 : 5) + r() * (thicket ? 12 : 5))
  }
  if (bt)
    for (let i = 0; i < 1400; i++) {
      const x = 144 + r() * 557,
        z = 190 + r() * 338
      if (x < 185 && z < 350) continue
      farTree(x, z, 4 + r() * 9)
    }
  if (bt) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = side * (9.28 + j * 5.65)
        garden.tree(x, -26.14 - (3 - j) * 2.97, 7.5 + j * 1.62, j % 2 === 0 ? 3 : 1)
      }
      garden.tree(side * 12, -47.86, 7.3, 4)
      garden.bed(side * 10.5, -21.46, 11.73, 1.57, true)
      garden.bed(side * 20.5, -18.35, 6.5, 1.87, true)
      garden.tree(side * 22.46, -35.44, 9.28, 3)
      garden.palm(side * 4.61, -41.99, 10.72)
    }
  }
  far.flush()
  return garden
}
