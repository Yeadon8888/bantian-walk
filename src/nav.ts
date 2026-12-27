import { type Point } from './geo'
import { Space, dist } from './space'

type Candidate = { point: Point; g: number; score: number; parent?: Candidate }
class Queue {
  values: Candidate[] = []
  add(a: Candidate) {
    let i = this.values.length
    this.values.push(a)
    while (i > 0) {
      const j = (i - 1) >> 1
      if (this.values[j].score <= a.score) break
      this.values[i] = this.values[j]
      i = j
    }
    this.values[i] = a
  }
  take() {
    const a = this.values[0],
      last = this.values.pop()!
    if (this.values.length) {
      let i = 0
      while (i * 2 + 1 < this.values.length) {
        let left = i * 2 + 1
        if (left + 1 < this.values.length && this.values[left + 1].score < this.values[left].score) left++
        if (last.score <= this.values[left].score) break
        this.values[i] = this.values[left]
        i = left
      }
      this.values[i] = last
    }
    return a
  }
}
/** Walkable paths are derived from the same blockers as manual movement. */
export function plan(space: Space, start: Point, end: Point, step = 2, limit = 15500): Point[] {
  const radius = 0.64
  if (space.clear(start, end, radius)) return [end]
  const queue = new Queue(),
    best = new Map<number, number>()
  const id = (p: Point) =>
    Math.round((p[0] - start[0]) / step) * 100000 + Math.round((p[1] - start[1]) / step)
  const first: Candidate = { point: start, g: 0, score: dist(start, end) }
  queue.add(first)
  best.set(id(start), 0)
  let visited = 0
  while (queue.values.length && visited++ < limit) {
    let e = queue.take()
    if ((best.get(id(e.point)) ?? Infinity) < e.g) continue
    if (dist(e.point, end) < step * 2.5 && space.clear(e.point, end, radius)) {
      const path = [end]
      while (e.parent) {
        path.push(e.point)
        e = e.parent
      }
      path.reverse()
      let a = start
      const out: Point[] = []
      for (let i = 0; i < path.length; i++) {
        if (i === path.length - 1 || !space.clear(a, path[i + 1], radius)) {
          out.push(path[i])
          a = path[i]
        }
      }
      return out
    }
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue
        const point: Point = [e.point[0] + step * dx, e.point[1] + step * dz],
          key = id(point),
          g = e.g + Math.hypot(dx, dz) * step
        if ((best.get(key) ?? Infinity) <= g + 0.001) continue
        if (space.hit(...point, radius) || !space.clear(e.point, point, e.parent ? radius : 0.457))
          continue
        best.set(key, g)
        queue.add({ point, g, score: g + dist(point, end) * 1.19, parent: e })
      }
  }
  return []
}
