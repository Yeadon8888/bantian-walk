import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeSpace, dist, angleDiff } from '../src/space'
import { trafficLoops, DriverLine } from '../src/lanes'
const data = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
test('both lanes close smoothly and stay off buildings and reservoir banks', () => {
  const loops = trafficLoops(data)
  assert.equal(loops.length, 2)
  const space = makeSpace(data, true)
  for (const lane of loops) {
    assert.ok(lane.length > 1200 && lane.length < 1950)
    assert.ok(dist(lane.sample(-1), lane.sample(lane.length - 1)) < 0.001)
    for (let s = 0; s < lane.length; s += 1) {
      const { x, z, yaw } = lane.get(s)
      assert.ok(Number.isFinite(yaw))
      assert.ok(Math.abs(angleDiff(yaw, lane.get(s + 0.34).yaw)) < 0.31, 'sharp turn at ' + s)
      assert.equal(space.hit(x, z, 1.04), '')
    }
  }
})
test('no traffic outside its authored district', () =>
  assert.deepEqual(trafficLoops({ ...data, ways: [] }), []))

test('vehicles yield on a crossing, respect the car in front and resume', () => {
  const [lane] = trafficLoops(data)
  const line = new DriverLine(lane, [42, 56, 68, 78], 9)
  const person = lane.sample(92)
  for (let i = 0; i < 260; i++) {
    line.step(0.05, person)
    for (const s of line.progress) assert.ok(dist(person, lane.sample(s)) > 3.2)
    for (let n = 1; n < 4; n++) assert.ok(line.progress[n] - line.progress[n - 1] > 6.51)
  }
  assert.equal(line.pace[3], 0)
  for (let i = 0; i < 85; i++) line.step(0.05)
  assert.ok(line.progress[3] > 100)
})
