import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gait, stroll } from '../src/gait'
test('foot contact and fixed segment lengths over a walking cycle', () => {
  for (let s = 0; s < 2.38; s += 0.005) {
    const left = gait(s, -1),
      right = gait(s, 1)
    assert.ok(Math.abs(left.hip - right.hip) < 1e-7)
    assert.ok(Math.min(left.ankle, right.ankle) <= 0.09201, 'one planted foot')
    for (const step of [left, right]) {
      assert.ok(Math.abs(Math.hypot(step.kneeY - step.hip, step.kneeZ) - 0.425) < 0.0001)
      assert.ok(Math.abs(Math.hypot(step.kneeY - step.ankle, step.kneeZ - step.along) - 0.425) < 0.0001)
    }
  }
})
test('walkers slow before changing direction and stay on the path', () => {
  let last = 0
  for (let i = 0; i < 800; i++) {
    const p = stroll([0, 0], [8, 0], i * 0.035, 1.2)
    assert.ok(p.x >= 0 && p.x <= 8 && p.z === 0)
    assert.ok(Math.abs(p.x - last) < 0.043)
    last = p.x
  }
})
