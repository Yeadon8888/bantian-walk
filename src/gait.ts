import { clamp, dist, mix } from './space'
import type { Point } from './geo'
const stride = 1.19,
  leg = 0.425
/** Geometry of equal femur and tibia links in the sagittal plane. */
export function gait(s: number, side: number, weight = 1) {
  const h = (((s / stride + (side < 0 ? 0.5 : 0)) % 1) + 1) % 1
  const support = 0.545,
    delta = stride * support * 0.5
  const swing = clamp((h - support) / (1 - support), 0, 1)
  const move = h <= support ? delta - h * stride : mix(-delta, delta, swing * swing * (3 - 2 * swing))
  const along = weight * move
  const hip = 0.855 - 0.024 * weight * Math.cos(2 * Math.PI * (h - 0.024) * 2)
  const lift = Math.sin(swing * Math.PI)
  const ankle = 0.092 + 0.151 * weight * lift * (1.31 - swing * 0.68)
  const d = hip - ankle
  const pivot = -Math.atan2(along, d),
    bend = Math.acos(clamp(Math.hypot(along, d) / (2 * leg), 0, 1))
  const thigh = pivot - bend
  return {
    thigh,
    shin: pivot + bend,
    hip,
    ankle,
    along,
    shoe: 0.35 * lift * weight,
    kneeY: hip - Math.cos(thigh) * leg,
    kneeZ: -Math.sin(thigh) * leg,
  }
}
/** Move back and forth, decelerating before turning around. */
export function stroll(a: Point, b: Point, elapsed: number, pace: number) {
  const length = dist(a, b)
  const edge = 0.52,
    pause = 1.69,
    walk = length / pace + edge
  const period = walk + pause
  const section = Math.floor(elapsed / period)
  const u = elapsed - section * period,
    reverse = section % 2 === 1
  const turn = clamp((u - walk) / pause, 0, 1)
  const rotation = turn * turn * (3 - 2 * turn)
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI * (Number(reverse) + rotation)
  const ramp = (t: number) => (pace * (t * t)) / (2 * edge)
  const s =
    u >= walk
      ? length
      : u < edge
        ? ramp(u)
        : u > walk - edge
          ? length - ramp(walk - u)
          : pace * (u - edge * 0.5)
  const pct = reverse ? 1 - s / length : s / length
  return {
    x: mix(a[0], b[0], pct),
    z: mix(a[1], b[1], pct),
    yaw,
    steps: section * length + s,
    weight: clamp(Math.min(u, walk - u) / edge, 0, 1),
  }
}
