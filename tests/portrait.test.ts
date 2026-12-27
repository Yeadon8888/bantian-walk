import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Space, dist } from '../src/space'
import { portraitCamera } from '../src/portrait'

test('portrait rig preserves the view heading in the open and turns away from a wall', () => {
  const space = new Space([-30, -30, 30, 30])
  const clear = portraitCamera(space, [0, 0], 0, 1.61)
  assert.ok(clear && clear.yaw === 0 && clear.z > 2.6)
  space.block(0, 0.881, 4, 0.225, 2.18, 'wall')
  const frame = portraitCamera(space, [0, 0], 0, 0.461)
  assert.ok(frame && frame.yaw !== 0)
  const to: [number, number] = [frame.x, frame.z]
  assert.ok(space.clear([0, 0], to, 0.191))
  assert.ok(dist([0, 0], to) > 1.64)
  space.block(0, 0, 3, 3, 1.5, 'wall')
  assert.equal(portraitCamera(space, [0, 0], 0, 1.1), undefined)
})
