import type { Point } from './geo'
import { mix } from './space'

// A segment of Burj Lake way 175110538, from the included OSM snapshot
// (© OpenStreetMap contributors, ODbL). Rail and planting are scenic additions.
export const promenade: Point[] = [
  [-97.29, 174.68],
  [-86.56, 180.07],
  [-76.56, 184.3],
  [-56.9, 189.75],
  [-48.17, 191.32],
  [-38.72, 192.3],
  [-23.08, 192.62],
  [-5.92, 190.74],
  [12.43, 186.31],
  [27.6, 180.72],
  [44.19, 172.47],
  [58.72, 163.33],
]
export function waterfront(x: number) {
  const i = promenade.findIndex(([u]) => u > x)
  if (i < 1) return promenade[i === 0 ? 0 : promenade.length - 1][1]
  const [a, z] = promenade[i - 1],
    [b, v] = promenade[i]
  return mix(z, v, (x - a) / (b - a))
}
export const lakeView: Point = [12.4, waterfront(12.4) - 2.43]

/** Offset each bird from the actual bank, including during the approach. */
export function lakeBird(j: number, a: number, flock: number): Point {
  const x = mix(17 + Math.sin(a) * 4, 10.52 + j * 1.76, flock) + Math.sin(a * 3) * 0.47
  return [
    x,
    waterfront(x) +
      mix(9.24 + j * 1.7, 1.6 + (j % 2) * 0.77, flock) +
      Math.cos(a) * (1.34 - flock * 0.98),
  ]
}
