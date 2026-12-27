import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layout, roomInfo, type RoomName } from '../src/rooms-layout'
import { dist } from '../src/space'
import { places } from '../src/places'
import { plan } from '../src/nav'
for (const zone of Object.keys(roomInfo) as RoomName[]) {
  test(zone + ' has no blocked interactions or unreachable exits', () => {
    const s = layout(zone)
    const spots = places('bantian', zone)
    assert.ok(spots.some((o) => o.icon === 'exit'))
    let pos = roomInfo[zone].start
    assert.equal(s.hit(...pos, 0.64), '')
    for (const site of spots) {
      assert.equal(s.hit(...site.at, 0.64), '', site.id + ' encroached')
      const route = plan(s, pos, site.at, 0.72)
      assert.ok(route.length, site.id + ' unreachable')
      for (const p of route) {
        pos = s.move(pos, p[0] - pos[0], p[1] - pos[1])
        assert.ok(dist(pos, p) < 0.034)
      }
    }
  })
}
