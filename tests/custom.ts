import { readFileSync } from 'node:fs'
import { type District, type Feature, frame } from '../src/geo'

/** Same size and centre as a user-requested Overpass crop. No network calls. */
export function neighbourhood(dx = 0, dz = 0): District {
  const map: District = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
  const select = (features: Feature[]) =>
    features.filter((f) => {
      for (const p of f.pts) {
        p[0] -= dx
        p[1] -= dz
      }
      return f.pts.some(([x, z]) => Math.abs(x) <= 417 && Math.abs(z) <= 417)
    })
  map.origin = frame(map.origin).unproject([dx, dz])
  map.bounds = [-417, -417, 417, 417]
  map.ways = select(map.ways)
  map.nodes = select(map.nodes)
  return map
}
