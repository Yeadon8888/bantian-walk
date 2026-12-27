import type { Point } from './geo'
import type { Space } from './space'

/** The forecourt canopy is an interpretation of the curved glass arcades of the podium. */
export function roofPoint(u: number, v: number, y = 0): [number, number, number] {
  const x = 33.52 * u
  const z = -5.9 - 4.56 * u + 5.2 * (1 - u * u) + (6.37 + 6.74 * u * u) * v
  const height = 12.92 + 2.68 * (1 - u * u) - 0.55 * v * v + 1.17 * u * v + 0.991 * Math.sin(u * Math.PI)
  return [x, height + y, z]
}
export const trunks = [-0.545, 0.545]
export const toXZ = ([x, _, z]: [number, number, number]): Point => [x, z]
export function arcadeCollisions(s: Space) {
  for (let i = 0; i < 22; i++) {
    const a = i / 11 - 1,
      b = (i + 1) / 11 - 1
    const corners = [roofPoint(a, -1), roofPoint(b, -1), roofPoint(b, 1), roofPoint(a, 1)]
    const heights = corners.map((p) => p[1])
    s.add(corners.map(toXZ), Math.max(...heights) + 1.49, '星廊顶棚', Math.min(...heights) - 2.23)
  }
  for (const u of trunks) {
    const [x, y, z] = roofPoint(u, 0)
    s.circle(x, z, 1.63, 1.14, '花池')
    s.circle(x, z, 0.54, y, '星廊柱')
    s.add(
      [
        [x - 2, z - 2],
        [x + 2, z - 2],
        [x + 2, z + 2],
        [x - 2, z + 2],
      ],
      y - 0.65,
      '斜撑',
      5.46,
    )
    s.block(x, z, 8.75, 11, y, '斜撑', 8e-3, 9.11)
  }
}
