import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  origin,
  bbox,
  frame,
  building,
  roadWidth,
  convert,
  query,
  extent,
  validateCore,
  type District,
} from '../src/geo'
import { makeSpace, Space, dist, rect } from '../src/space'
const m: District = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
const s = makeSpace(m, true)
test('projection is metric and respects north', () => {
  const f = frame(origin)
  assert.deepEqual(f.project(origin), [0, 0])
  assert.ok(f.project({ lat: origin.lat + 0.001, lon: origin.lon })[1] < -110)
  assert.ok(Math.abs(f.project({ lat: origin.lat, lon: origin.lon + 0.001 })[0] - 102.8) < 0.2)
  for (let i = 0; i < 500; i++) assert.ok(dist(f.project(f.unproject([i, -i])), [i, -i]) < 1e-6)
})
test('snapshot contains two distinct 369 m towers and a passable station', () => {
  validateCore(m)
  assert.equal(m.ways.filter((w) => w.t.building && building(w).source === 'height').length, 2)
  assert.match(s.hit(-59, 0), /西座/)
  assert.match(s.hit(59, 0), /东座/)
  assert.ok(s.clear([0, 145], [0, -38]))
  assert.ok(s.clear([-150, 208], [-150, 20]))
  assert.equal(s.hit(-82, 149), '文化艺术中心')
  assert.equal(s.hit(174, 380), '水岸')
  assert.ok(m.ways.filter((w) => roadWidth(w.t)).length > 145)
  assert.ok(extent(m.ways.find((w) => w.id === 1190193567)!.pts).x > 58)
})
test('substeps prevent tunnelling and preserve sliding on diagonals', () => {
  const room = new Space([-40, -40, 40, 40])
  room.add(rect(1, 0, 0.25, 20), 12)
  assert.ok(room.move([-3, 0], 22, 0)[0] < 0.5)
  const p = room.move([-1, 0], 4, 6)
  assert.ok(p[1] > 5.9 && !room.hit(...p))
  const angled = new Space([-40, -40, 40, 40])
  angled.block(0, 0, 22, 2, 3, '', 0.42)
  const q = angled.move([0, 3], 0, -8)
  assert.ok(Math.abs(q[0]) > 1 && !angled.hit(...q))
  assert.ok(angled.hit(0, 0, 0.1, 2))
  assert.ok(!angled.hit(0, 0, 0.1, 4))
  assert.ok(!s.hit(...s.safe([59, -1])))
})
test('reject overlarge imports and bad data, strip unused attributes', () => {
  assert.throws(() => query([20, 110, 30, 121]))
  assert.throws(() => convert({ elements: [] }))
  assert.throws(() => validateCore({ ...m, ways: m.ways.filter((x) => x.id !== 1190193567) }))
  const v = convert(
    {
      osm3s: { timestamp_osm_base: m.at },
      elements: [
        {
          id: 1,
          type: 'way',
          ...origin,
          tags: { highway: 'footway', contact: 'excluded' },
          geometry: [origin, origin, { ...origin, lat: 22.6077 }],
        },
      ],
    },
    origin,
    bbox,
  )
  assert.deepEqual(v.ways[0].t, { highway: 'footway' })
  assert.equal(v.ways[0].pts.length, 2)
})
test('a second district keeps the 828 m spire as a building part', () => {
  const d: District = JSON.parse(readFileSync('public/data/dubai.json', 'utf8'))
  assert.ok(d.ways.length > 1000)
  assert.equal(building(d.ways.find((w) => w.id === 137147715)!).height, 828)
  assert.throws(() => validateCore(d))
  assert.ok(makeSpace(d, false).hit(-20, 0))
})
