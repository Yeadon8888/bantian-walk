import {
  frame,
  convert,
  building,
  isMain,
  validateCore,
  type District,
  type LatLon,
  type Feature,
  type Point,
} from './geo'
import { checkBounds } from './localdata'
import { checkImported } from './validation'

export const maxFileBytes = 8 * 1024 * 1024

/**
 * Accept this game's local-metre JSON exports. Rebuild features with the
 * same allowlist and coordinate limits as an online import. Files never
 * choose network endpoints, asset paths, UI markup or storage keys.
 */
export function readSnapshot(text: string) {
  const bad = '无法读取地图，请选择从本游戏导出的街区 JSON 文件。'
  if (text.length > maxFileBytes) throw Error('地图文件大于 8 MB。')
  let value: District
  try {
    value = JSON.parse(text)
  } catch {
    throw Error(bad)
  }
  if (!value || value.v !== 1 || typeof value.at !== 'string' || !Number.isFinite(Date.parse(value.at)))
    throw Error(bad)
  const lat = value.origin?.lat,
    lon = value.origin?.lon
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 84 || Math.abs(lon) > 179.94)
    throw Error(bad)
  const origin: LatLon = { lat, lon },
    f = frame(origin)
  if (!Array.isArray(value.bounds) || value.bounds.length !== 4 || !value.bounds.every(Number.isFinite))
    throw Error(bad)
  const [x0, z0, x1, z1] = value.bounds
  if (x0 >= 0 || x1 <= 0 || z0 >= 0 || z1 <= 0 || x1 - x0 > 2400 || z1 - z0 > 2200)
    throw Error('快照尺寸或中心点异常。')
  const sw = f.unproject([x0, z1]),
    ne = f.unproject([x1, z0])
  if (
    !Array.isArray(value.ways) ||
    !Array.isArray(value.nodes) ||
    value.ways.length > 4900 ||
    value.nodes.length > 6800
  )
    throw Error(bad)
  let total = 0
  const coordinate = (p: Point) => {
    if (!Array.isArray(p) || p.length !== 2 || p.some((c) => !Number.isFinite(c) || Math.abs(c) > 9500))
      throw Error(bad)
    return f.unproject(p)
  }
  const unpack =
    (type: 'way' | 'node') =>
    ({ id, t, pts }: Feature) => {
      if (
        !Number.isSafeInteger(id) ||
        !t ||
        typeof t !== 'object' ||
        Array.isArray(t) ||
        !Array.isArray(pts) ||
        pts.length > 1600 ||
        (total += pts.length) > 65000 ||
        pts.length < (type === 'way' ? 2 : 1)
      )
        throw Error(bad)
      return {
        type,
        id,
        tags: t,
        ...coordinate(pts[0]),
        geometry: type === 'way' ? pts.map(coordinate) : undefined,
      }
    }
  const elements = [...value.ways.map(unpack('way')), ...value.nodes.map(unpack('node'))]
  const result = checkBounds(
    convert(
      { osm3s: { timestamp_osm_base: new Date(value.at).toISOString().replace('.000Z', 'Z') }, elements },
      origin,
      [sw.lat, sw.lon, ne.lat, ne.lon],
    ),
  )
  if (!result.ways.some((f) => f.t.building && building(f).height > 0))
    throw Error('快照内没有可用的地上建筑。')
  const city = isMain(result) ? 'bantian' : 'custom'
  if (city === 'bantian') validateCore(result)
  checkImported(result, city)
  return { result, city } as const
}
