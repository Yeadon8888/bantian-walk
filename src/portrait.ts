import type { Point } from './geo'
import type { Space } from './space'
import { clamp } from './space'

export type Snap = 'normal' | 'wave' | 'cheer' | 'dance'
export const poses: Snap[] = ['normal', 'wave', 'cheer', 'dance']
export const captions = ['当前画面', '挥手', '欢呼', '跳舞']

/** Find a camera at the player's height, favouring the current bearing.
 * Stop at walls and handrails, including those that are too low to block an eye ray.
 */
export function portraitCamera(space: Space, [x, z]: Point, yaw: number, aspect: number) {
  const aim = aspect < 0.82 ? 3.36 : 2.87
  let camera: { x: number; z: number; yaw: number; field: number; distance: number } | undefined
  let score = -Infinity
  for (const a of [0, 0.16, -0.16, 0.43, -0.43, 0.82, -0.82, 1.4, -1.4, 2.04, -2.04, Math.PI]) {
    const y = yaw + a
    const stepX = -Math.sin(y),
      stepZ = Math.cos(y)
    let d = 0.16
    while (d < aim) {
      if (space.hit(x + stepX * d, z + stepZ * d, 0.198, 0.95)) break
      d += 0.08
    }
    d -= 0.08
    const merit = d - 0.38 * Math.abs(a)
    if (d < 1.25 || merit <= score) continue
    const field = clamp((2 * Math.atan((aspect < 0.82 ? 1.55 : 1.38) / d) * 180) / Math.PI, 49, 84)
    camera = { x: x + stepX * d, z: z + stepZ * d, yaw: y, field, distance: d }
    score = merit
    if (d > aim - 0.09) break
  }
  return camera
}
