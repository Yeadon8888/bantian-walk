import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { type District } from '../src/geo'
import { inside, interpolate, makeSpace } from '../src/space'
import { bank, inDeck, rails, shore, boardwalk } from '../src/shore'
import { findPlace, views, stars } from '../src/places'

const city: District = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
const lake = city.ways.find((f) => f.id === 221900172)!
const space = makeSpace(city, true)
test('the promenade follows Yabao without masking the water collision', () => {
  assert.ok(bank.every(([x, z]) => lake.pts.some((p) => p[0] === x && p[1] === z)))
  for (let j = 1; j < bank.length; j++)
    for (let i = 0; i <= 24; i++) {
      const [x, z] = interpolate(rails[j - 1], rails[j], i / 24)
      assert.ok(Math.abs(shore(z) - x - 0.34) < 0.00001)
      assert.equal(space.hit(x, z, 0.09), '湖畔栏杆')
      assert.equal(space.hit(x - 3.2, z, 0.62), '')
      assert.ok(!inside(x - 3.2, z, lake.pts))
      assert.ok(inside(x + 1.2, z, lake.pts))
    }
})
test('the water view, visit point and nearby stars are on dry decking', () => {
  const [x, , z] = views.lake
  for (const [u, v] of [[x, z], findPlace('lake').at, stars[14], stars[15]]) {
    assert.ok(inDeck(u, v))
    assert.ok(inside(u, v, boardwalk))
    assert.equal(space.hit(u, v, 0.63), '')
  }
})
