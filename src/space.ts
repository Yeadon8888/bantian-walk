import { extent, solidHeight, outline, type District, type Point } from './geo'
import { railCollision } from './shore'
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const interpolate = (a: Point, b: Point, t: number): Point => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
]
export const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export function closest(x: number, z: number, a: Point, b: Point): Point {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    s = dx * dx + dz * dz
  const k = s ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / s, 0, 1) : 0
  return [a[0] + dx * k, a[1] + dz * k]
}
export function inside(x: number, z: number, p: Point[]) {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i],
      [xj, zj] = p[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) odd = !odd
  }
  return odd
}
export function ring(x: number, z: number, rx: number, rz = rx, n = 16) {
  return Array.from({ length: n }, (_, i): Point => [
    x + rx * Math.cos((i * 2 * Math.PI) / n),
    z + rz * Math.sin((i * 2 * Math.PI) / n),
  ])
}
export function rect(x: number, z: number, w: number, d: number, turn = 0) {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  return [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ].map(([i, j]): Point => [x + (c * i * w + s * j * d) / 2, z + (c * j * d - s * i * w) / 2])
}
interface Solid {
  p: Point[]
  h: number
  bottom: number
  b: ReturnType<typeof extent>
  name: string
}
import { arcadeCollisions } from './arcade-layout'
import { bankCollision } from './waterside'
const cell = 18
const hash = (x: number, z: number) => Math.floor(x / cell) * 10000 + Math.floor(z / cell)
export class Space {
  private cells = new Map<number, Solid[]>()
  solids: Solid[] = []
  constructor(public bounds: [number, number, number, number]) {}
  add(pts: Point[], height: number, name = '', bottom = 0) {
    const p = outline(pts),
      b = extent(p)
    if (
      p.length < 3 ||
      b.x0 > this.bounds[2] + 5 ||
      b.z0 > this.bounds[3] + 5 ||
      b.x1 < this.bounds[0] - 5 ||
      b.z1 < this.bounds[1] - 5
    )
      return
    const obj = { p, b, h: height, name, bottom }
    this.solids.push(obj)
    for (
      let x = Math.floor((Math.max(this.bounds[0], b.x0) - 3) / cell);
      x <= Math.floor((Math.min(this.bounds[2], b.x1) + 3) / cell);
      x++
    )
      for (
        let z = Math.floor((Math.max(this.bounds[1], b.z0) - 3) / cell);
        z <= Math.floor((Math.min(this.bounds[3], b.z1) + 3) / cell);
        z++
      ) {
        const k = x * 10000 + z
        if (!this.cells.has(k)) this.cells.set(k, [])
        this.cells.get(k)!.push(obj)
      }
  }
  block(x: number, z: number, w: number, d: number, h: number, name = '', turn = 0, bottom = 0) {
    this.add(rect(x, z, w, d, turn), h, name, bottom)
  }
  circle(x: number, z: number, r: number, h: number, name = '') {
    this.add(ring(x, z, r, r, 12), h, name)
  }
  hit(x: number, z: number, r = 0.46, y = 0) {
    if (
      x < this.bounds[0] + r ||
      x > this.bounds[2] - r ||
      z < this.bounds[1] + r ||
      z > this.bounds[3] - r
    )
      return 'edge'
    const near = this.cells.get(hash(x, z))
    if (!near) return ''
    for (const { h, b, p, name, bottom } of near) {
      if (y > h || y < bottom || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue
      if (inside(x, z, p)) return name || 'solid'
      for (let i = 0; i < p.length; i++) {
        const [a, c] = closest(x, z, p[i], p[(i + 1) % p.length])
        if ((x - a) ** 2 + (z - c) ** 2 < r * r) return name || 'solid'
      }
    }
    return ''
  }
  /** Keep the near clip plane in front of the closest possible solid in flight.
   * A bound on the horizontal distance is sufficient and avoids mesh raycasts.
   */
  flightNear(x: number, z: number, y: number, base: number) {
    let clip = base
    for (const o of this.solids) {
      if (y > o.h + clip * 3 || y < o.bottom - clip * 3) continue
      const { x0, x1, z0, z1 } = o.b
      const gap = Math.max(x0 - x, x - x1, z0 - z, z - z1)
      if (gap < clip * 3 + 2.8) clip = Math.min(clip, Math.max(0.151, (gap - 2.8) * 0.31))
      if (clip <= 0.151) break
    }
    return clip
  }
  /** Resolve short steps and slide on the tangent of oblique façades. */
  move(from: Point, dx: number, dz: number, r = 0.46, y = 0): Point {
    let [x, z] = from
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.24))
    dx /= steps
    dz /= steps
    for (let i = 0; i < steps; i++) {
      let a = x + dx,
        b = z + dz
      if (this.hit(a, b, r, y)) {
        for (const s of this.cells.get(hash(a, b)) || []) {
          if (
            s.h < y ||
            s.bottom > y ||
            a < s.b.x0 - r ||
            a > s.b.x1 + r ||
            b < s.b.z0 - r ||
            b > s.b.z1 + r
          )
            continue
          for (let j = 0; j < s.p.length; j++) {
            const [cx, cz] = closest(a, b, s.p[j], s.p[(j + 1) % s.p.length])
            const d = Math.hypot(a - cx, b - cz)
            if (d < r && d > 1e-6) {
              a = cx + ((a - cx) * (r + 0.001)) / d
              b = cz + ((b - cz) * (r + 0.001)) / d
            }
          }
        }
        if (this.hit(a, b, r, y)) {
          if (!this.hit(x + dx, z, r, y)) x += dx
          else if (!this.hit(x, z + dz, r, y)) z += dz
          continue
        }
      }
      x = a
      z = b
    }
    return [x, z]
  }
  clear(a: Point, b: Point, r = 0.54) {
    const n = Math.ceil(dist(a, b) / 0.42) || 1
    for (let i = 0; i <= n; i++)
      if (this.hit(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), r)) return false
    return true
  }
  safe(near: Point, r = 0.75, max = 140): Point {
    if (!this.hit(...near, r)) return near.slice() as Point
    for (let radius = 1; radius <= max; radius++) {
      const n = Math.ceil(radius * 5)
      for (let i = 0; i < n; i++) {
        const x = near[0] + Math.cos((2 * Math.PI * i) / n) * radius,
          z = near[1] + Math.sin((2 * Math.PI * i) / n) * radius
        if (!this.hit(x, z, r)) return [x, z]
      }
    }
    throw new Error('周围没有合适的落脚点')
  }
}
export const theatre: Point = [-82, 149]
export function hallEdge(t: number, f = 1): Point {
  const q = 1 + 0.105 * Math.cos(3 * t - 1.96) + 0.035 * Math.cos(5 * t - 1)
  return [
    theatre[0] + (40 * q * Math.cos(t) + 7 * Math.sin(t)) * f,
    theatre[1] + 36 * q * Math.sin(t) * f,
  ]
}
export function makeSpace(map: District, bantian: boolean) {
  const [x0, z0, x1, z1] = map.bounds
  const s = new Space([x0 + 6, z0 + 6, x1 - 6, z1 - 6])
  for (const w of map.ways) {
    const height = solidHeight(w)
    const bottom = Math.max(0, parseFloat(w.t.min_height) || 0)
    if (height > bottom) s.add(w.pts, height, w.t.name || '楼宇', bottom)
    if (w.t.natural === 'water') s.add(w.pts, 0.1, '水岸')
  }
  if (bantian) {
    bankCollision(s)
    arcadeCollisions(s)
    railCollision(s)
  }
  if (bantian)
    s.add(
      Array.from({ length: 72 }, (_, i) => hallEdge((i * Math.PI) / 36, 0.91)),
      37,
      '文化艺术中心',
    )
  return s
}
