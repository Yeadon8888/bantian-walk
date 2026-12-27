import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Space, dist } from '../src/space'
import { arcadeCollisions, roofPoint, trunks } from '../src/arcade-layout'

test('arched canopy remains open to pedestrians but blocks a flight through the roof', () => {
  const space = new Space([-90, -90, 90, 90])
  arcadeCollisions(space)
  assert.ok(space.clear([0, 24], [0, -25]))
  const [x, h, z] = roofPoint(0, 0)
  assert.ok(!space.hit(x, z, 0.43, 8.7))
  assert.equal(space.hit(x, z, 0.43, h), '星廊顶棚')
  assert.equal(space.hit(x, z, 0.43, h + 2), '')
  const stopped = space.move([0, 24], 0, -49, 0.38, h)
  assert.ok(stopped[1] > 5.4 && stopped[1] < 7)
  for (const y of [0, 8.7, h + 2]) {
    assert.ok(dist(space.move([0, 24], 0, -49, 0.38, y), [0, -25]) < 1e-4)
  }
  for (const u of trunks) {
    const [x, _, z] = roofPoint(u, 0)
    assert.equal(space.hit(x, z, 0.41), '花池')
    assert.equal(space.hit(x, z, 0.41, 4.3), '星廊柱')
    assert.equal(space.hit(x + 1.7, z, 0.41, 8), '斜撑')
  }
})
test('overhead slabs do not affect sliding along a wall on the ground', () => {
  const s = new Space([-25, -25, 25, 25])
  s.block(0, 0, 10, 10, 12, 'rain roof', 0, 9)
  s.block(0, 0, 3, 12, 6, 'base')
  const p = s.move([4, 8], -4, -8, 0.5, 0)
  assert.ok(p[0] >= 2 && p[1] < 0.1)
  assert.equal(s.hit(0, 0, 0.47, 7), '')
  assert.equal(s.hit(0, 0, 0.47, 11), 'rain roof')
})
