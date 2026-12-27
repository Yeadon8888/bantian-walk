import type { Point } from './geo'
import type { Space } from './space'

// A short western stretch of OSM way 221900172, in the same local frame as
// bantian.json (© OpenStreetMap contributors, ODbL). The boardwalk is fictional.
export const bank: Point[] = [
  [183.14, 277.57],
  [181.28, 287.37],
  [180.6, 295],
  [176.89, 308.5],
  [169.94, 325.57],
  [158.07, 339.95],
  [145.5, 348.01],
]
export const deckLevel = 0.147
export const shore = (z: number) => {
  const i = bank.findIndex((p) => p[1] > z)
  if (i <= 0) return bank[i === 0 ? 0 : bank.length - 1][0]
  const [x0, z0] = bank[i - 1],
    [x, z1] = bank[i]
  return x0 + ((x - x0) * (z - z0)) / (z1 - z0)
}
export const platform = (z: number) => 10.42 + Math.max(0, Math.min(1, (z - 307) / 35)) * 2.48
export function inDeck(x: number, z: number, pad = 0) {
  if (z < bank[0][1] - pad || z > bank.at(-1)![1] + pad) return false
  const diff = shore(z) - x
  return diff >= 0.04 - pad && diff <= platform(z) + pad
}
export const rails = bank.map(([x, z]): Point => [x - 0.34, z])
export const landside = bank.map(([x, z]): Point => [x - platform(z), z])
export const shorePath: Point[] = [
  [123, 224],
  [132, 239],
  [175.6, 290],
]
export const boardwalk = bank.map(([x, z]): Point => [x - 0.044, z]).concat(landside.slice().reverse())

export function railCollision(space: Space) {
  for (let i = 1; i < rails.length; i++) {
    const [x, z] = rails[i - 1],
      [u, v] = rails[i]
    space.block(
      (x + u) / 2,
      (z + v) / 2,
      Math.hypot(x - u, z - v) + 0.12,
      0.178,
      1.27,
      '湖畔栏杆',
      -Math.atan2(v - z, u - x),
    )
  }
}
