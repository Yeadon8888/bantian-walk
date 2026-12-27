import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Relief, expand } from '../src/relief'
import { extent } from '../src/geo'
const read = (name: string) => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))
const terrain = read('terrain'),
  perimeter = read('surround')
test('the background shares the origin and leaves gameplay and lake levels undisturbed', () => {
  const relief = new Relief(terrain, perimeter)
  assert.throws(() => new Relief({ ...terrain, origin: { lat: 0, lon: 0 } }, perimeter))
  assert.equal(relief.heights.length, 48841)
  for (let x = -990; x <= 990; x += 29)
    for (let z = -769; z <= 766; z += 31) assert.ok(relief.height(x, z) < 0 && relief.height(x, z) > -1)
  assert.ok(Math.max(...relief.heights) > 285)
  for (let j = 0; j < relief.size - 1; j += 7)
    for (let i = 0; i < relief.size - 1; i += 7) {
      const x = (i - 110) * 42,
        z = (j - 110) * 42
      assert.ok(Math.abs(relief.height(x, z) - relief.heights[j * relief.size + i]) < 0.001)
    }
})
test('perimeter geometry does not duplicate any building in the playable OSM snapshot', () => {
  const ids = new Set(read('bantian').ways.map((a: { id: number }) => a.id))
  for (const [id, h, source, kind, ...p] of perimeter.structures) {
    assert.ok(!ids.has(id))
    ids.add(id)
    assert.ok(h > 0 && h < 370)
    assert.ok([0, 1, 2].includes(source) && kind >= 2 && kind <= 4)
    const { x, z } = extent(expand(p))
    assert.ok(Math.hypot(x, z) < 3580)
    assert.ok(p.length % 2 === 0 && p.length >= 6)
  }
  assert.ok(
    perimeter.structures.length > 2350 && perimeter.roads.length > 580 && perimeter.water.length > 10,
  )
})
