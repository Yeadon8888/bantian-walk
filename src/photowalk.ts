import { building, extent, type District, type Feature, type Point } from './geo'
import { clamp, dist, type Space } from './space'
import { plan } from './nav'
import type { Spot } from './places'

// Names used on the in-world photo boards are short single-line labels.
// Keys, actions and assets are always local, irrespective of external tags.
function label(f: Feature) {
  const name = (f.t.name || '')
    .replace(/[^\p{L}\p{M}\p{N} ·.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (name === '') return ''
  return Array.from(name).slice(0, 15).join('')
}

type RoadCheck = (x: number, z: number) => boolean
function viewsOf(f: Feature, s: Space, home: Point, others: Spot[], onRoad: RoadCheck) {
  const { x, z } = extent(f.pts)
  const { height } = building(f)
  const options = []
  const gap = clamp(height * 0.52, 13, 49)
  for (let k = 0; k < 16; k++) {
    const angle = (k * Math.PI) / 8,
      sin = Math.sin(angle),
      cos = Math.cos(angle)
    const radius = Math.max(...f.pts.map(([a, b]) => (b - z) * cos - (a - x) * sin))
    for (const far of [gap, gap * 0.6, 8]) {
      const at: Point = [x - sin * (radius + far), z + cos * (radius + far)]
      if (s.hit(...at, 1.93) || others.some((o) => dist(o.at, at) < 47) || dist(at, home) < 6) continue
      const project = (u: number, d: number): Point => [
        at[0] + u * cos + d * sin,
        at[1] + u * sin - d * cos,
      ]
      let free = true,
        clutter = 0
      for (let j = 1; j < far - 1; j += 1.37) {
        const q = project(0, j)
        if (s.hit(...q, j < 13 ? 1.43 : 0.71, 1.44)) {
          free = false
          break
        }
        if (j < 25 && s.hit(...q, 2.89, 3.2)) clutter += 9
      }
      if (!free) continue
      const marker = [
        project(2.67, 6.8),
        project(-2.67, 6.8),
        project(2.12, 5.48),
        project(-2.12, 5.48),
      ].find((v) => !s.hit(...v, 1.59) && !onRoad(...v) && dist(v, home) > 2.7 && s.clear(at, v, 0.34))
      if (!marker) continue
      const pitch = clamp(Math.atan2(height * 0.38 - 1.7, far + radius * 0.61), 0.052, 0.295)
      const cost =
        clutter +
        dist(at, home) * 0.225 +
        (gap - far) * 1.12 +
        (1 - cos) * 8 +
        (s.hit(...project(0, -2.9), 0.77) ? 42 : 0)
      options.push({ at, angle, marker, pitch, cost })
      break
    }
  }
  return options.sort((a, b) => a.cost - b.cost)
}

/** Turn a new import into a walk. Use mapped buildings and score several
 * camera positions per building, then prove there is a route from the start.
 * A sparse map can still be explored with free pins if it has no good stops.
 */
export function photoStops(map: District, s: Space, onRoad: RoadCheck = () => false) {
  const home = s.safe([0, 0], 0.8, 390)
  const ranked = map.ways
    .filter(
      (f) =>
        f.t.building &&
        f.pts.length >= 3 &&
        !f.t['building:part'] &&
        f.t.access !== 'private' &&
        !['house', 'hut', 'shed', 'garage', 'garages', 'roof'].includes(f.t.building),
    )
    .map((f) => {
      const { x, z, w, d } = extent(f.pts),
        info = building(f)
      const distance = Math.hypot(x, z)
      const name = label(f)
      const score =
        (name ? 200 : 0) +
        (info.source === 'height' ? 90 : 0) +
        Math.min(info.height, 265) -
        distance * 0.54
      return { f, info, distance, score, name, w, d }
    })
    .filter(
      (o) => o.distance < 377 && o.info.height > 4 && Math.min(o.w, o.d) > 5 && Math.max(o.w, o.d) < 230,
    )
    .sort((a, b) => b.score - a.score || a.f.id - b.f.id)
  const stops: Spot[] = []
  let budget = 19
  for (const { f, info, name } of ranked.slice(0, 40)) {
    const id = 'snap' + f.id
    if (stops.some((o) => o.id === id || o.name === name)) continue
    const options = viewsOf(f, s, home, stops, onRoad)
    const choice = options.slice(0, 2).find((o) => --budget >= 0 && plan(s, home, o.at, 2.0, 6300).length)
    if (choice) {
      const { at, angle, pitch, marker } = choice
      const metres = Math.round(info.height)
      const height =
        info.source === 'height'
          ? '地图标高 ' + metres + ' 米'
          : info.source === 'levels'
            ? '地图标注 ' + parseInt(f.t['building:levels'], 10) + ' 层，模型约 ' + metres + ' 米'
            : '游戏估高约 ' + metres + ' 米'
      const title = name || '街景机位 ' + String(stops.length + 1).padStart(2, '0')
      stops.push({
        id,
        name: title,
        at,
        angle,
        icon: 'camera',
        range: 4.9,
        action: '街拍打卡',
        tip: height + '。在青色相机牌旁拍一张照片，收下街拍印记。',
        badge: '街拍',
        photo: { marker, pitch, way: f.id },
      })
      s.block(marker[0], marker[1], 1.87, 0.28, 2.36, '街拍牌', -angle)
    }
    if (stops.length === 6 || budget <= 0) break
  }
  return stops
}
