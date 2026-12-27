import { test } from 'node:test'
import assert from 'node:assert/strict'
import { origin, frame } from '../src/geo'
import { parseCoordinate, nearbyView } from '../src/coordinates'
test('read a chosen geographic point without opening a link', () => {
  const expected = { lat: 22.6074, lon: 114.0566 }
  for (const text of [
    '22.6074,114.0566',
    '22.6074，114.0566',
    '22.6074 114.0566',
    'https://maps.google.com/maps/@22.6074,114.0566,16z',
    'https://www.google.com/maps/search/?api=1&query=22.6074%2C114.0566',
    'https://www.google.com/maps/place/foo/@21.1,112.6,19z/data=!3d22.6074!4d114.0566!16',
    'https://www.openstreetmap.org/#map=15/22.6074/114.0566',
  ])
    assert.deepEqual(parseCoordinate(text), expected)
  assert.deepEqual(parseCoordinate('-34.3,-56.1'), { lat: -34.3, lon: -56.1 })
  for (const text of [
    'https://maps.app.goo.gl/example',
    'javascript:foo()',
    '90,190',
    'abc',
    '-121.4 34.6',
    '',
    '11.6,222.3',
  ])
    assert.equal(parseCoordinate(text), undefined, text)
})
test('offer a local model only for a matching point near the towers', () => {
  const f = frame(origin)
  assert.equal(nearbyView(origin), 'vista')
  assert.equal(nearbyView(f.unproject([-59, 1])), 'work')
  assert.equal(nearbyView(f.unproject([59, 0])), 'deck')
  assert.equal(nearbyView(f.unproject([174, 310])), 'lake')
  assert.equal(nearbyView(f.unproject([-82, 149])), 'music')
  assert.equal(nearbyView({ lat: 25.197, lon: 55.274 }), '')
  assert.equal(nearbyView({ lat: NaN, lon: 114.05 }), '')
})
