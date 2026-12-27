import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { frame, galaxyTowers, solidHeight, type District } from '../src/geo'
import { districtView } from '../src/framing'
import { makeSpace, rect } from '../src/space'
import { readSnapshot } from '../src/snapshot'
import { neighbourhood } from './custom'
import { photoStops } from '../src/photowalk'
import { lakeBird, lakeView } from '../src/dubai'
import { plan } from '../src/nav'

test('a custom crop of the twin towers reopens as a crop even at the exact site centre', () => {
  const area = neighbourhood()
  const { result, city } = readSnapshot(JSON.stringify(area))
  assert.equal(city, 'custom')
  assert.equal(result.ways.length, area.ways.length)
  assert.ok(galaxyTowers(result).every(Boolean))
  area.origin = frame(area.origin).unproject([62, 7])
  assert.ok(galaxyTowers(area).every((f) => !f))
})

test('import fits both crowns and bases on landscape and portrait displays, including off-centre requests', () => {
  for (const [dx, dz] of [
    [0, 0],
    [78, 95],
    [-83, -75],
    [135, 45],
  ]) {
    const data = neighbourhood(dx, dz)
    const space = makeSpace(data, false)
    for (const aspect of [16 / 9, 21 / 9, 1, 390 / 844, 375 / 812]) {
      const [x, y, z, cx, cy, cz, fov] = districtView(data, space, aspect)
      assert.ok(!space.hit(x, z, 1, y))
      const camera = new PerspectiveCamera(fov, aspect, 0.1, 2500)
      camera.position.set(x, y, z)
      camera.lookAt(cx, cy, cz)
      camera.updateMatrixWorld()
      for (const tower of galaxyTowers(data)) {
        assert.ok(tower)
        for (const [u, v] of tower.pts)
          for (const h of [0, solidHeight(tower)]) {
            const projected = new Vector3(u, h, v).project(camera)
            assert.ok(
              Math.abs(projected.x) < 0.895 && Math.abs(projected.y) < 0.84 && Math.abs(projected.z) < 1,
              JSON.stringify({ dx, dz, aspect, projected }),
            )
          }
      }
    }
  }
})

test('a second camera bearing avoids an obstructed viewpoint, even in a low-rise district', () => {
  const data = neighbourhood()
  data.ways = [{ id: 1, t: { building: 'house', height: '14' }, pts: rect(0, 0, 20, 20) }]
  const space = makeSpace(data, false)
  const [x, y, z] = districtView(data, space, 1)
  space.block(x, z, 20, 20, y + 22)
  const again = districtView(data, space, 1)
  assert.ok(!space.hit(again[0], again[2], 1, again[1]))
  data.bounds = [-45, -43, 45, 43]
  const small = makeSpace(data, false)
  const view = districtView(data, small, 0.46)
  assert.ok(view.every(Number.isFinite))
  assert.ok(!small.hit(view[0], view[2], 1, view[1]))
})

test('stepped towers use the same solid heights in flight as their visible podium and spire', () => {
  const data: District = JSON.parse(readFileSync('public/data/dubai.json', 'utf8'))
  const space = makeSpace(data, false)
  assert.equal(solidHeight(data.ways.find((w) => w.id === 446646206)!), 14.88)
  assert.ok(space.hit(-23, -2, 0.44, 810))
  assert.ok(!space.hit(-23, -2, 0.44, 831))
  assert.ok(space.hit(-26, 58, 0.28, 5))
  assert.ok(!space.hit(-26, 58, 0.28, 295))
})

test('dynamic stops use walkable viewpoints, do not inherit markup, and have a map-only fallback', () => {
  const data = neighbourhood()
  const east = data.ways.find((w) => w.id === 1190193567)!
  east.t.name = '\"<b>站点</b><img> 🏠'
  const space = makeSpace(data, false)
  const spots = photoStops(data, space)
  assert.ok(spots.length >= 4 && spots.length <= 6)
  assert.ok(spots.some((o) => o.photo?.way === east.id))
  for (const o of spots) {
    assert.doesNotMatch(o.name, /[<>"'&]/)
    assert.match(o.id, /^snap\d+$/)
    assert.ok(!space.hit(...o.at, 0.7))
    assert.equal(space.hit(...o.photo!.marker, 0.2), '街拍牌')
    assert.ok(plan(space, [0, 0], o.at).length > 0)
  }
  data.ways = [{ id: 5, t: { building: 'house' }, pts: rect(65, 24, 7, 7) }]
  assert.deepEqual(photoStops(data, makeSpace(data, false)), [])
})

test('the Burj Lake viewpoint stays on land and the entire bird path stays on mapped water', () => {
  const data: District = JSON.parse(readFileSync('public/data/dubai.json', 'utf8'))
  const space = makeSpace(data, false)
  assert.ok(!space.hit(...lakeView, 0.7))
  for (let j = 0; j < 5; j++)
    for (let m = 0; m <= 8; m++)
      for (let a = 0; a < 6.29; a += 0.21) {
        const point = lakeBird(j, a, m / 8)
        assert.equal(space.hit(...point, 0.01), '水岸')
      }
})
