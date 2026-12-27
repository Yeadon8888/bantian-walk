import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { type District, type Point, extent, twinIds } from '../src/geo'
import { roofPlan } from '../src/roof-plan'
import { inside, rect, interpolate } from '../src/space'

const data: District = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
function checkRoof(p: Point[], id: number) {
  const units = roofPlan(p, id, 2, true)
  assert.deepEqual(units, roofPlan(p, id, 2, true))
  for (const { x, z, w, d, turn } of units) {
    const corners = rect(x, z, w + 0.39, d + 0.39, turn)
    assert.ok(inside(x, z, p), 'roof centre ' + id)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 24; j++) {
        const [u, v] = interpolate(corners[i], corners[(i + 1) % 4], j / 24)
        assert.ok(inside(u, v, p), 'outside roof ' + id)
      }
  }
  return units.length
}

test('recesses and corners do not leave suspended roof parts', () => {
  const notch: Point[] = [
    [0, 0],
    [64, 0],
    [64, 54],
    [40.1, 54],
    [40.1, 6],
    [39.9, 6],
    [39.9, 54],
    [0, 54],
  ]
  assert.ok(checkRoof(notch, 987) > 0)
  assert.equal(
    checkRoof(
      [
        [1, 0],
        [3, 1],
        [3, 9],
      ],
      18,
    ),
    0,
  )
  let count = 0
  for (const f of data.ways) {
    if (!f.t.building || twinIds.some((id) => id === f.id)) continue
    const { x, z } = extent(f.pts)
    if (Math.abs(x) < 307 && Math.abs(z) < 315) count += checkRoof(f.pts, f.id)
  }
  assert.ok(count > 40)
})
