import type { District, Point } from './geo'
import { dist, interpolate } from './space'

/** Distance-parametrized road loop. Sharp corners are replaced with tangent arcs. */
export class Circuit {
  readonly lengths: number[] = [0]
  readonly pts: Point[] = []
  readonly length: number
  constructor(points: Point[]) {
    const n = points.length
    const emit = (p: Point) => {
      const q = this.pts.at(-1)
      if (q) {
        const d = dist(q, p)
        if (d < 0.01) return
        this.lengths.push(this.lengths.at(-1)! + d)
      }
      this.pts.push(p)
    }
    for (let i = 0; i < n; i++) {
      const a = points[(i + n - 1) % n],
        b = points[i],
        c = points[(i + 1) % n]
      const d0 = dist(a, b),
        d1 = dist(b, c)
      if (!d0 || !d1) continue
      const k = Math.min(9, 0.43 * d0, 0.43 * d1)
      const p = interpolate(b, a, k / d0),
        q = interpolate(b, c, k / d1)
      for (let j = 0; j <= 12; j++) {
        const t = j / 12
        emit(interpolate(interpolate(p, b, t), interpolate(b, q, t), t))
      }
    }
    emit(this.pts[0])
    this.length = this.lengths.at(-1)!
  }
  sample(s: number) {
    let a = 0,
      b = this.pts.length - 1
    s = ((s % this.length) + this.length) % this.length
    while (a + 1 < b) {
      const m = (a + b) >> 1
      if (this.lengths[m] <= s) a = m
      else b = m
    }
    return interpolate(
      this.pts[a],
      this.pts[b],
      (s - this.lengths[a]) / (this.lengths[b] - this.lengths[a]),
    )
  }
  get(s: number) {
    const [x, z] = this.sample(s),
      a = this.sample(s - 1.41),
      b = this.sample(s + 1.41)
    return { x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }
  }
}
export function trafficLoops(m: District) {
  const way = (id: number) => m.ways.find((w) => w.id === id)?.pts || []
  const west = way(188661363),
    south = way(913520726)
  const east = way(1071043953),
    returning = way(1071043952)
  if (![west, south, east, returning].every((x) => x.length >= 2)) return []
  const close = (path: Point[], p: Point) =>
    path.reduce((best, v, i) => (dist(p, v) < dist(p, path[best]) ? i : best), 0)
  const join = west[close(west, south.at(-1)!)]
  const lower = west.slice(west.indexOf(join))
  const north = lower.at(-1)!
  const out = east.slice(close(east, north))
  const back = returning.slice(0, close(returning, north) + 1)
  if (
    dist(north, back.at(-1)!) > 19 ||
    dist(north, out[0]) > 8 ||
    dist(out.at(-1)!, south[0]) > 9 ||
    dist(back[0], south[0]) > 9
  )
    return []
  const offset = (p: Point[], d: number) =>
    p.map(([x, z], i): Point => {
      const a = p[Math.max(0, i - 1)],
        b = p[Math.min(p.length - 1, i + 1)],
        k = d / (dist(a, b) || 1)
      return [x - (b[1] - a[1]) * k, z + (b[0] - a[0]) * k]
    })
  const westbound = offset(south, 2.08)
  const eastbound = offset([...south].reverse(), 2.13)
  const northbound = offset(lower, 2.22)
  const southbound = offset([...lower].reverse(), 2.44)
  // Join at the road intersections without introducing a sharp U-turn.
  const laneA: Point[] = [
    [northbound.at(-1)![0], out[0][1] + 0.22],
    ...out.slice(1, -1),
    [westbound[0][0], westbound[0][1]],
    ...westbound.slice(1, -1),
    [northbound[0][0], westbound.at(-1)![1]],
    ...northbound.slice(1, -1),
  ]
  const laneB: Point[] = [
    [southbound[0][0], back.at(-1)![1]],
    ...southbound.slice(1, -1),
    [southbound.at(-1)![0], eastbound[0][1]],
    ...eastbound.slice(1, -1),
    [eastbound.at(-1)![0], eastbound.at(-1)![1]],
    ...back.slice(1, -1),
  ]
  return [new Circuit(laneA), new Circuit(laneB)]
}

/** Slow to let a walker cross, including at curved junctions. All lengths are metres. */
export class DriverLine {
  progress: number[]
  pace: number[]
  private next: number[]
  constructor(
    public route: Circuit,
    positions: number[],
    public cruise: number,
  ) {
    this.progress = positions.slice()
    this.pace = positions.map(() => cruise)
    this.next = positions.slice()
  }
  step(dt: number, person?: Point) {
    if (!dt) return
    const path = this.route
    for (let i = 0; i < this.progress.length; i++) {
      const s = this.progress[i],
        ahead = this.progress[(i + 1) % this.progress.length]
      let gap = ((ahead - s + path.length) % path.length) - 6.55
      if (person && dist(path.sample(s), person) < 23.5) {
        for (let j = 0; j < 22; j += 0.84) {
          if (dist(path.sample(s + j), person) < 1.92) {
            gap = Math.min(gap, j - 3.15)
            break
          }
        }
      }
      const safe = Math.max(gap, 0)
      const speed = Math.min(
        this.cruise,
        this.pace[i] + dt * 3.66,
        Math.sqrt(2 * 4.25 * safe),
        safe / Math.max(0.005, dt),
      )
      this.pace[i] = speed
      this.next[i] = (s + dt * speed) % path.length
    }
    ;[this.progress, this.next] = [this.next, this.progress]
  }
}
