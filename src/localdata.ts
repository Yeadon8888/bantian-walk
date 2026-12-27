import { asset } from './assets'
import {
  convert,
  query,
  square,
  origin,
  bbox,
  validateCore,
  building,
  type District,
  type LatLon,
} from './geo'
import type { City } from './places'

export const cities = { bantian: '深圳坂田', dubai: '迪拜市区', custom: '自选街区' }
export function readCity(): City {
  const p = new URLSearchParams(location.search)
  if (p.has('dubai')) return 'dubai'
  if (p.has('local')) return 'custom'
  return 'bantian'
}
const keys = 'bantian.3d.v1:'
export function load<T>(key: string, otherwise: T): T {
  try {
    return JSON.parse(localStorage.getItem(keys + key) ?? 'null') ?? otherwise
  } catch {
    return otherwise
  }
}
export function save(key: string, data: unknown) {
  try {
    localStorage.setItem(keys + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
export function forget(key: string) {
  try {
    localStorage.removeItem(keys + key)
  } catch {}
}
export function goCity(c: City, options: Record<string, string> = {}) {
  const p = new URLSearchParams(options)
  if (c === 'dubai') p.set('dubai', '1')
  if (c === 'custom') p.set('local', '1')
  const url = new URL(location.href)
  url.search = p.toString()
  url.hash = ''
  location.assign(url.href)
}
export function checkBounds(m: District) {
  if (
    m.v !== 1 ||
    !m.at ||
    !Number.isFinite(Date.parse(m.at)) ||
    !m.ways.length ||
    m.ways.length > 4900 ||
    m.nodes.length > 6800 ||
    !m.bounds.every(Number.isFinite) ||
    m.bounds[2] - m.bounds[0] > 2400 ||
    m.bounds[3] - m.bounds[1] > 2200 ||
    m.bounds[2] - m.bounds[0] < 80 ||
    m.bounds[3] - m.bounds[1] < 80
  )
    throw Error('地图范围超出支持的大小，请换一个中心点。')
  let total = 0
  for (const f of m.ways) {
    total += f.pts.length
    if (
      f.pts.length > 1600 ||
      total > 55000 ||
      f.pts.some((p) => p.some((c) => !Number.isFinite(c) || Math.abs(c) > 9500))
    )
      throw Error('本地地物过大，请选取其他范围。')
  }
  return m
}
export async function maps(city: City): Promise<{ map: District; override: boolean }> {
  const overrides = load<District | null>('map.' + city, null)
  if (overrides) {
    try {
      if (city === 'bantian') validateCore(overrides)
      return { map: checkBounds(overrides), override: true }
    } catch {
      forget('map.' + city)
    }
  }
  if (city === 'custom') throw Error('这台设备还没有自选街区。请先打开坂田漫游，在设置中输入街区中心。')
  const response = await fetch(asset('data/' + city + '.json'))
  if (!response.ok) throw Error('未载入街区数据，请在线刷新页面。')
  const map: District = await response.json()
  if (city === 'bantian') validateCore(map)
  return { map, override: false }
}
export function importMap(raw: Parameters<typeof convert>[0], o?: LatLon) {
  const result = checkBounds(o ? convert(raw, o, square(o, 417)) : convert(raw, origin, bbox))
  if (!o) validateCore(result)
  if (!result.ways.some((f) => f.t.building && building(f).height > 0))
    throw Error('附近没有找到可用的建筑。')
  return result
}
export async function getMap(o: LatLon | undefined, signal: AbortSignal) {
  if (
    o &&
    (!Number.isFinite(o.lat) ||
      !Number.isFinite(o.lon) ||
      Math.abs(o.lat) > 84 ||
      Math.abs(o.lon) > 179.94)
  )
    throw Error('请确认纬度、经度均为有效的十进制度。')
  const q = query(o ? square(o, 417) : bbox)
  const url = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q)
  const resp = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (resp.status === 429) {
    const seconds = Number(resp.headers.get('Retry-After'))
    throw Error('地图服务正在限流，' + (seconds > 0 ? '请在 ' + seconds + ' 秒后重试。' : '请稍后重试。'))
  }
  if (!resp.ok) throw Error('地图服务暂时不可用（' + resp.status + '），当前场景不会改变。')
  if (Number(resp.headers.get('content-length')) > 14000000) throw Error('街区数据较多，请更换中心。')
  const body = await resp.text()
  if (body.length > 14000000) throw Error('数据量较大，请更换中心。')
  return importMap(JSON.parse(body), o)
}
