import { origin, extent, type Point, type LatLon } from './geo'
import { asset } from './assets'
import { clamp, mix } from './space'

export interface Grid {
  v: number
  origin: LatLon
  step: number
  radius: number
  samples: number[]
}
export interface Perimeter {
  v: number
  origin: LatLon
  structures: number[][]
  roads: number[][]
  water: number[][]
  buildingsAt: string
  roadsAt: string
  streetsAt: string
}

export function expand(points: number[]) {
  const path: Point[] = []
  for (let j = 0; j < points.length - 1; j += 2) path.push([points[j], points[j + 1]])
  return path
}
export const falloff = (x: number, z: number) =>
  clamp(Math.max((Math.abs(x) - 1020) / 492, (Math.abs(z) - 788) / 516), 0, 1)
const smooth = (v: number) => v * v * (3 - 2 * v)
export class Relief {
  heights: Float32Array
  urban: Float32Array
  size: number
  constructor(
    public dem: Grid,
    public context: Perimeter,
  ) {
    const { radius: r, step, samples } = dem
    const n = (this.size = 2 * r + 1)
    for (const d of [dem, context])
      if (d.v !== 1 || d.origin.lon !== origin.lon || d.origin.lat !== origin.lat)
        throw Error('外围坐标不匹配')
    if (r !== 110 || step !== 42 || samples.length !== n * n || samples.some((h) => !Number.isFinite(h)))
      throw Error('外围地形不完整')
    this.heights = new Float32Array(n * n)
    this.urban = new Float32Array(n * n)
    const at = (i: number, j: number) => samples[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)]
    // Smooth roof and canopy returns. Keep the streets and basins at their playable datum.
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i - r) * step,
          z = (j - r) * step
        const offset =
          at(i, j) * 0.52 + 0.12 * (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) - at(r, r)
        this.heights[j * n + i] = smooth(falloff(x, z)) * offset - 0.044
      }
    const stamp = (x: number, z: number, weight: number, range: number) => {
      const a = x / step + r,
        b = z / step + r,
        s = range / step
      for (let j = Math.max(0, Math.floor(b - s)); j < n && j <= b + s; j++)
        for (let i = Math.max(0, Math.floor(a - s)); i < n && i <= a + s; i++) {
          const t = 1 - ((i - a) ** 2 + (j - b) ** 2) / s ** 2
          if (t > 0) this.urban[j * n + i] = Math.max(this.urban[j * n + i], weight * smooth(t))
        }
    }
    for (const list of context.structures) {
      const { x, z, w, d } = extent(expand(list.slice(4)))
      stamp(x, z, 1, 126 + Math.min(80, (w + d) * 0.27))
    }
    for (const line of context.roads)
      for (let i = 3; i < line.length; i += 2) stamp(line[i], line[i + 1], 0.34, 98)
  }
  height(x: number, z: number) {
    const { radius: r, step } = this.dem,
      n = this.size
    const a = clamp(r + x / step, 0, n - 1.00001),
      b = clamp(r + z / step, 0, n - 1.00001)
    const i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j,
      k = j * n + i,
      h = this.heights
    if (u + v < 1) return mix(h[k], h[k + 1], u) + v * (h[k + n] - h[k])
    return mix(h[k + n], h[k + n + 1], u) + (1 - v) * (h[k + 1] - h[k + n + 1])
  }
}
export async function loadRelief(): Promise<Relief | undefined> {
  const json = async (name: string) => {
    const response = await fetch(asset('data/' + name + '.json'))
    if (!response.ok) throw Error(name + ' not available')
    return response.json()
  }
  try {
    const [grid, perimeter] = await Promise.all([json('terrain'), json('surround')])
    return new Relief(grid, perimeter)
  } catch (e) {
    console.warn('外围地形未加载，保留基础街区', e)
  }
}
