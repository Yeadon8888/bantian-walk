import { type District } from './geo'
import { makeSpace } from './space'
import { plan } from './nav'
import { places, spawn } from './places'
export function checkImported(data: District, city: 'bantian' | 'custom') {
  const space = makeSpace(data, city === 'bantian')
  if (city === 'custom') {
    const home = space.safe([0, 0], 0.8, 390)
    if (!home.every(Number.isFinite)) throw Error('没有找到可走的道路。')
    return
  }
  let prev = spawn.bantian
  for (const p of places('bantian')) {
    if (space.hit(...p.at, 0.6) || !plan(space, prev, p.at).length)
      throw Error('新版地图影响既有游玩路线，已保留原地图。')
    prev = p.at
  }
}
