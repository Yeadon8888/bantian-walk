import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makeSpace } from '../src/space'

test('the flying camera can approach the 92 m east facade of the west tower without clipping it', () => {
  const city = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
  const space = makeSpace(city, true)
  const x = -21.7,
    z = 6,
    h = 92
  assert.equal(space.hit(x, z, 0.4, h), '')
  assert.ok(space.flightNear(x, z, h, 4.324) < 0.9)
  assert.equal(space.flightNear(-185, 517, 229, 7), 7)
  assert.equal(space.flightNear(x, z, 495, 7), 7)
})
