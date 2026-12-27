/** The single local frame shared by the mesh builder, movement, and notebook. */
export type Point = [number, number]
export type LatLon = { lat: number; lon: number }
export const origin: LatLon = { lat: 22.6074573, lon: 114.05658725 }
export const bbox = [22.6006, 114.047, 22.6145, 114.0663] as const
export const twinIds = [1190193566, 1190193567] as const
export const layers = [
  'building',
  'highway',
  'natural',
  'waterway',
  'leisure',
  'landuse',
  'railway',
  'amenity',
  'shop',
  'tourism',
  'public_transport',
] as const
export type Tags = Record<string, string>
export interface Feature {
  id: number
  pts: Point[]
  t: Tags
}
export interface District {
  v: 1
  at: string
  origin: LatLon
  bounds: [number, number, number, number]
  ways: Feature[]
  nodes: Feature[]
}
type Raw = { type: string; id: number; tags: Tags; geometry?: LatLon[] } & LatLon
export function frame(o: LatLon) {
  const rad = Math.PI / 180,
    phi = o.lat * rad
  const k = Math.sqrt(1 - 0.00669437999014 * Math.sin(phi) ** 2)
  const east = (6378137 / k) * Math.cos(phi) * rad
  const south = ((6378137 * (1 - 0.00669437999014)) / k ** 3) * rad
  return {
    project: ({ lat, lon }: LatLon): Point => [(lon - o.lon) * east, (o.lat - lat) * south],
    unproject: ([x, z]: Point) => ({ lon: o.lon + x / east, lat: o.lat - z / south }),
  }
}
export function query(box: readonly number[]) {
  if (
    box.length !== 4 ||
    !box.every(Number.isFinite) ||
    box[0] < -85 ||
    box[1] < -180 ||
    box[2] > 85 ||
    box[3] > 180 ||
    box[2] <= box[0] ||
    box[3] <= box[1] ||
    box[2] - box[0] > 0.026 ||
    box[3] - box[1] > 0.043
  )
    throw Error('请选择较小的有效范围')
  return (
    '[out:json][timeout:40][bbox:' +
    box.join(',') +
    '];(way[highway];way[building];way["building:part"];way[natural~"^(water|wood|scrub|grassland)$"];way[waterway];way[leisure];way[landuse];way[railway=station];node[railway=subway_entrance];node[amenity];node[shop];node[highway];node[natural=tree];node[tourism];node[public_transport];);out tags geom;'
  )
}
export function square(o: LatLon, half = 500) {
  const f = frame(o)
  const sw = f.unproject([-half, half])
  const ne = f.unproject([half, -half])
  return [sw.lat, sw.lon, ne.lat, ne.lon].map((n) => +n.toFixed(7))
}
export function convert(
  raw: { osm3s?: { timestamp_osm_base: string }; elements?: Raw[]; remark?: string },
  o: LatLon = origin,
  bounds: readonly number[] = bbox,
): District {
  query(bounds)
  if (raw.remark || !raw.elements?.length || !raw.osm3s?.timestamp_osm_base)
    throw Error('地图没有返回完整数据')
  const f = frame(o)
  const quant = (p: LatLon): Point => {
    const [x, z] = f.project(p)
    return [Math.round(x * 100) / 100, Math.round(z * 100) / 100]
  }
  const [minX, maxZ] = quant({ lon: bounds[1], lat: bounds[0] })
  const [maxX, minZ] = quant({ lon: bounds[3], lat: bounds[2] })
  const map: District = {
    v: 1,
    at: raw.osm3s.timestamp_osm_base,
    origin: o,
    bounds: [minX, minZ, maxX, maxZ],
    ways: [],
    nodes: [],
  }
  const use = new Set([
    ...layers,
    'name',
    'building:levels',
    'building:part',
    'height',
    'min_height',
    'lanes',
    'oneway',
    'width',
    'bridge',
    'tunnel',
    'ref',
    'surface',
    'access',
    'layer',
    'water',
    'foot',
  ])
  for (const e of raw.elements) {
    if (!e.tags || !Number.isSafeInteger(e.id) || !['way', 'node'].includes(e.type)) continue
    const pts = (e.type === 'node' ? [e] : e.geometry || [])
      .filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon))
      .map(quant)
      .filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1])
    if (pts.length < (e.type === 'node' ? 1 : 2)) continue
    const t: Tags = {}
    for (const key of use) if (typeof e.tags[key] === 'string') t[key] = e.tags[key].slice(0, 96)
    const dest = e.type === 'node' ? map.nodes : map.ways
    dest.push({ id: e.id, pts, t })
  }
  if (!map.ways.some((a) => a.t.highway || a.t.building)) throw Error('没有找到可用街道或建筑')
  return map
}
export const extent = (pts: Point[]) => {
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity
  for (const [x, z] of pts) {
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    z0 = Math.min(z0, z)
    z1 = Math.max(z1, z)
  }
  return { x0, x1, z0, z1, x: (x1 + x0) / 2, z: (z1 + z0) / 2, w: x1 - x0, d: z1 - z0 }
}
export const outline = (pts: Point[]) =>
  pts.length > 2 && pts[0][0] === pts.at(-1)![0] && pts[0][1] === pts.at(-1)![1]
    ? pts.slice(0, -1)
    : pts.slice()
export function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
export function building(f: Feature) {
  const t = f.t,
    n = Number.parseFloat(t['building:levels']),
    h = Number.parseFloat(t.height),
    r = random(f.id)
  const office = t.building === 'commercial' || t.building === 'office'
  if (
    t.building === 'train_station' ||
    t.building === 'underground' ||
    t.tunnel === 'yes' ||
    n === 0 ||
    Number(t.layer) < 0
  )
    return { height: 0, source: 'subsurface' }
  if (h > 0) return { height: Math.min(1000, h), source: 'height' }
  if (n > 0) return { height: Math.min(900, n * (office ? 4.1 : 3.18) + 1.2), source: 'levels' }
  const { w, d } = extent(f.pts)
  const floors =
    t.building === 'retail'
      ? 4
      : office
        ? 13 + Math.floor(r() * 12)
        : ['shed', 'garage', 'roof', 'hut', 'kiosk', 'garages'].includes(t.building) || Math.min(w, d) < 5
          ? 1
          : t.building === 'apartments'
            ? 12 + Math.floor(r() * 16)
            : t.building === 'house'
              ? 3
              : 3 + Math.floor(r() * 7)
  return {
    height: floors * (office ? 4.1 : t.building === 'retail' ? 5 : 3.35) + 0.7,
    source: 'estimate',
  }
}
/** The complex at the foot of the Burj has a single OSM footprint. The
 * heights above its podium are modelled separately as stepped building parts. */
export function solidHeight(f: Feature) {
  if (!f.t.building && !(f.t['building:part'] && f.t.height)) return 0
  if (f.id === 446646206 && f.t['building:levels'] === '163') return 14.88
  return building(f).height
}
export function roadWidth(t: Tags) {
  if (
    !t.highway ||
    t.tunnel === 'yes' ||
    Number(t.layer) < 0 ||
    ['proposed', 'construction', 'elevator', 'platform', 'raceway'].includes(t.highway)
  )
    return 0
  const m = Number.parseFloat(t.width),
    n = Number(t.lanes)
  if (m > 0 && m <= 40) return m
  if (n > 0 && n < 10) return n * 3.35 + 0.7
  return (
    (
      {
        primary: 12.6,
        secondary: 10,
        trunk: 14,
        tertiary: t.oneway === 'yes' ? 7.6 : 12,
        residential: 9,
        unclassified: 7,
        footway: 2.3,
        path: 1.6,
        steps: 2,
        pedestrian: 5,
        cycleway: 2.5,
        service: 4.5,
        motorway: 13,
      } as Record<string, number>
    )[t.highway] ?? 6
  )
}
// A smaller user crop can be centred on the exact same coordinates as
// the curated scene. Only a full-size export can restore that scene.
const local = frame(origin)
const [west, south] = local.project({ lat: bbox[0], lon: bbox[1] })
const [east, north] = local.project({ lat: bbox[2], lon: bbox[3] })
export const isMain = (map: District) =>
  [west, north, east, south].every((v, i) => Math.abs(map.bounds[i] - v) < 0.1) &&
  twinIds.every((id) => map.ways.find((w) => w.id === id)) &&
  Math.abs(map.origin.lon - origin.lon) < 1e-7 &&
  Math.abs(map.origin.lat - origin.lat) < 1e-7
/** Match a tower by both OSM identity and projected footprint. Never infer it
 * from a city name, nor place a model at an unrelated map's local origin. */
export function galaxyTowers(map: District) {
  const [cx, cz] = frame(map.origin).project(origin)
  return twinIds.map((id, i) => {
    const f = map.ways.find((w) => w.id === id && w.t.building)
    if (!f || building(f).height !== 369) return undefined
    const b = extent(f.pts)
    return Math.hypot(b.x - cx - (i ? 59 : -59), b.z - cz) > 6 ||
      Math.abs(b.w - 66) > 5 ||
      Math.abs(b.d - 65) > 5
      ? undefined
      : f
  })
}
export function validateCore(map: District) {
  if (
    !isMain(map) ||
    map.ways.length < 300 ||
    ![727054447, 221900172, 188661363].every((id) => map.ways.find((w) => w.id === id))
  )
    throw Error('关键地物缺失，保留原快照')
  for (const [i, id] of twinIds.entries()) {
    const f = map.ways.find((w) => w.id === id)!,
      b = extent(f.pts)
    if (
      Math.hypot(b.x - (i ? 59 : -59), b.z) > 6 ||
      building(f).height !== 369 ||
      f.t['building:levels'] !== '73'
    )
      throw Error('双塔位置或高度变更，需先检查地标与入口')
  }
}
