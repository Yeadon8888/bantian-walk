import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readSnapshot } from '../src/snapshot'
import { type District } from '../src/geo'

const data = readFileSync('public/data/bantian.json', 'utf8')
test('round-trip the walkable model and imported street map offline', () => {
  const doc: District = JSON.parse(data)
  const { city, result } = readSnapshot(data)
  assert.equal(city, 'bantian')
  assert.deepEqual(result, doc)
  const elsewhere = readSnapshot(readFileSync('public/data/dubai.json', 'utf8'))
  assert.equal(elsewhere.city, 'custom')
  assert.ok(elsewhere.result.ways.length > 500)
})
test('ignore unrelated keys and reject files with unusable coordinates or features', () => {
  const doc: District = JSON.parse(data)
  doc.ways[0].t.other = 'unrelated'
  assert.equal(readSnapshot(JSON.stringify(doc)).result.ways[0].t.other, undefined)
  for (const text of [
    '[{}]',
    'none',
    '{}',
    JSON.stringify({ ...doc, origin: { lat: 180, lon: 30 } }),
    JSON.stringify({ ...doc, bounds: [-24, -100, 5000, 100] }),
  ])
    assert.throws(() => readSnapshot(text))
  doc.ways[1].pts[0][0] = 1e10
  assert.throws(() => readSnapshot(JSON.stringify(doc)))
})
