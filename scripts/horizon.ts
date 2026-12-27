/** Fetch only the context visible outside the playable block. Never called by the game. */
import { PNG } from 'pngjs'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import {
  origin,
  frame,
  type Point,
  type Feature,
  type District,
  outline,
  building,
  roadWidth,
  extent,
} from '../src/geo'
const agent = 'BantianWalk/1.0 (github.com/Yeadon8888/bantian-walk)'
const dir = '.artifacts/'
mkdirSync(dir, { recursive: true })
function read(path: string, url: string, q?: string) {
  const name = dir + path
  if (!process.argv.includes('--reuse')) {
    const args = [
      '-fsSL',
      '--compressed',
      '-A',
      agent,
      '--max-time',
      '89',
      '--max-filesize',
      '30000000',
      '-o',
      name,
    ]
    if (q) args.push('--get', '--data-urlencode', 'data=' + q)
    execFileSync('curl', [...args, url])
  }
  return readFileSync(name)
}
const api = 'https://overpass-api.de/api/interpreter'
const towers = JSON.parse(
  read(
    'perimeter-osm.json',
    api,
    '[out:json][timeout:60];way[building](around:3300,22.6074573,114.05658725);out tags geom qt;',
  ).toString(),
)
const routes = JSON.parse(
  read(
    'perimeter-roads.json',
    api,
    '[out:json][timeout:55];(way[highway~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link)$"](around:3450,22.6074573,114.05658725);way[natural=water](around:3450,22.6074573,114.05658725););out tags geom qt;',
  ).toString(),
)
const sideStreets = JSON.parse(
  read(
    'perimeter-local.json',
    api,
    '[out:json][timeout:45];way[highway~"^(residential|living_street|unclassified|service|secondary_link|tertiary_link)$"](around:2360,22.6074573,114.05658725);out tags geom qt;',
  ).toString(),
)
const main: District = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
const frame0 = frame(origin),
  known = new Set(main.ways.map((f) => f.id))
const structures: number[][] = [],
  roads: number[][] = [],
  water: number[][] = []
if (
  towers.remark ||
  routes.remark ||
  sideStreets.remark ||
  sideStreets.elements.length < 250 ||
  towers.elements.length < 1800 ||
  routes.elements.length < 550
)
  throw Error('Incomplete response from Overpass')
for (const raw of [...towers.elements, ...routes.elements, ...sideStreets.elements]) {
  if (known.has(raw.id) || raw.type !== 'way' || !raw.tags || !raw.geometry?.length) continue
  known.add(raw.id)
  const project = (g: { lat: number; lon: number }) =>
    frame0.project(g).map((x) => Math.round(x)) as Point
  const unique = (p: Point, i: number, l: Point[]) => !i || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]
  const geom: Point[] = raw.geometry.map(project).filter(unique)
  const pts = outline(geom)
  const f: Feature = { id: raw.id, t: raw.tags, pts }
  if (pts.some((p) => Math.max(...p.map(Math.abs)) > 5800)) continue
  if (f.t.building && pts.length > 2) {
    const { height, source } = building(f)
    if (height <= 0) continue
    const category = ['office', 'commercial'].includes(f.t.building)
      ? 2
      : ['apartments', 'residential'].includes(f.t.building)
        ? 3
        : 4
    const { w, d } = extent(pts)
    if (w < 2 || d < 2) continue
    structures.push([
      f.id,
      Math.round(height),
      source === 'height' ? 2 : source === 'levels' ? 1 : 0,
      category,
      ...pts.flat(),
    ])
  } else if (f.t.highway && geom.length > 1) {
    const w = roadWidth(f.t)
    if (w > 0) roads.push([f.id, Math.round(w), f.t.bridge === 'yes' ? 1 : 0, ...geom.flat()])
  } else if (f.t.natural === 'water' && pts.length > 2) water.push([f.id, ...pts.flat()])
}
const xyz = new Map<string, PNG>()
for (const x of [3345, 3346])
  for (const y of [1783, 1784]) {
    const file = read(
      'sz-terrain-' + x + '-' + y + '.png',
      'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/' + x + '/' + y + '.png',
    )
    const pixels = PNG.sync.read(file)
    if (pixels.width !== 256 || pixels.height !== 256) throw Error('Invalid raster dimensions')
    xyz.set(x + ',' + y, pixels)
  }
function elevation(x: number, z: number) {
  const { lat, lon } = frame0.unproject([x, z])
  const X = ((lon + 180) / 360) * 4096,
    Y = (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 2048
  const x0 = Math.floor(X),
    y0 = Math.floor(Y)
  const data = xyz.get(x0 + ',' + y0)?.data
  if (!data) throw new Error('Missing elevation tile')
  const offset = 4 * (Math.floor((Y - y0) * 256) * 256 + Math.floor((X - x0) * 256))
  return data[offset] * 256 + data[offset + 1] + data[offset + 2] / 256 - 32768
}
const step = 42,
  radius = 110,
  samples: number[] = []
for (let j = -radius; j <= radius; j++)
  for (let i = -radius; i <= radius; i++) {
    const x = i * step,
      z = j * step
    const height =
      0.52 * elevation(x, z) +
      0.12 * (elevation(x - 24, z) + elevation(x + 24, z) + elevation(x, z - 24) + elevation(x, z + 24))
    samples.push(Math.round(height))
  }
const blocks = {
  v: 1,
  origin,
  structures,
  roads,
  water,
  buildingsAt: towers.osm3s.timestamp_osm_base,
  roadsAt: routes.osm3s.timestamp_osm_base,
  streetsAt: sideStreets.osm3s.timestamp_osm_base,
}
const grid = { v: 1, origin, step, radius, samples }
if (Math.min(...samples) < -12 || Math.max(...samples) > 880 || structures.length < 1750)
  throw Error('Unexpected source data')
writeFileSync('public/data/surround.json', JSON.stringify(blocks) + '\n')
writeFileSync('public/data/terrain.json', JSON.stringify(grid) + '\n')
console.log(
  'OSM',
  structures.length,
  'buildings',
  structures.filter((b) => b[2] === 2).length,
  'tagged heights',
  structures.filter((b) => b[2] === 1).length,
  'level counts',
  roads.length,
  'roads',
  water.length,
  'water polygons',
)
console.log(
  'Terrain',
  samples.length,
  'elevations',
  Math.min(...samples),
  'to',
  Math.max(...samples),
  'at origin',
  samples[(samples.length - 1) / 2],
)
