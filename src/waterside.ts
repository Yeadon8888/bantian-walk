import { rect, type Space, ring } from './space'
import type { Point } from './geo'
export const court: Point = [65, 115]
export const island: Point = [21.85, 11.83]
export const basin: Point = [35.5, 21.4]
export const canals = [
  [-8.6, 97.94, 4.88, 18.9],
  [8.6, 97.94, 4.88, 18.9],
  [-8.6, 123.42, 4.88, 17.8],
  [8.6, 123.42, 4.88, 17.8],
  [-9, 39, 6.68, 42],
  [9, 39, 6.68, 42],
]
export const nRim = 128
export function ellipse(a: number, axes: Point): Point {
  return [court[0] + axes[0] * Math.cos(a), court[1] + axes[1] * Math.sin(a)]
}
export const walks: Point[] = [
  [16.27, 2.49],
  [2.49, 16.27],
]
export const inBridge = ([x, z]: Point) =>
  Math.abs(z - court[1]) <= 2.71 || Math.abs(x - court[0]) <= 3.44
export function pools() {
  const polys = canals.map(([x, z, w, d]) => rect(x, z, w, d))
  const outer = ring(...court, ...basin, nRim),
    inner = ring(...court, ...island, nRim)
  for (let i = 0; i < nRim; i++) {
    const j = (i + 1) % nRim
    const piece = [inner[i], outer[i], outer[j], inner[j]]
    if (piece.some(inBridge)) continue
    polys.push(piece)
  }
  return polys
}
export function bankCollision(space: Space) {
  for (const p of pools()) space.add(p, 0.22, '亲水平台')
  for (const side of [-1, 1]) {
    space.circle(court[0] + side * 11.46, court[1], 1.05, 4.87, '花廊立柱')
  }
  space.circle(court[0], court[1] - 0.05, 1.68, 1.2, '风铃')
}
