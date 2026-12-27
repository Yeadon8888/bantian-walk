import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makeSpace, dist } from '../src/space'
import { places, spawn } from '../src/places'
import { plan } from '../src/nav'
for (const name of ['bantian', 'dubai'] as const) {
  test(name + ' landmarks have collision-free walking routes', () => {
    const map = JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))
    const s = makeSpace(map, name === 'bantian')
    let a = spawn[name]
    for (const place of places(name)) {
      const b = place.at
      assert.equal(s.hit(...place.at, 0.64), '', place.id + ' unreachable')
      const route = plan(s, a, b)
      assert.ok(route.length, 'path to ' + place.id)
      for (const target of route) {
        assert.ok(s.clear(a, target, 0.5), place.id + ' must not cut corners')
        a = s.move(a, target[0] - a[0], target[1] - a[1])
        assert.ok(dist(a, target) < 0.05)
      }
    }
  })
}
