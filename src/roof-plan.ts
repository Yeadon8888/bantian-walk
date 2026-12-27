import { type Point, outline, extent, random } from './geo'
import { inside, dist } from './space'

export type Equipment = 'plant' | 'vent' | 'solar' | 'glass' | 'garden'
export interface Bay {
  x: number
  z: number
  turn: number
  w: number
  d: number
  part: Equipment
}

// Liang–Barsky against an axis-aligned bay in the roof's local coordinates.
// Checking just its corners would miss indentations in an L- or U-shaped roof.
function crosses(a: Point, b: Point, u: number, v: number, hw: number, hd: number) {
  let lo = 0,
    hi = 1
  for (const i of [0, 1]) {
    const p = a[i] - (i ? v : u),
      d = b[i] - a[i],
      r = i ? hd : hw
    if (Math.abs(d) < 0.00001) {
      if (Math.abs(p) > r) return false
      continue
    }
    const A = (-r - p) / d,
      B = (r - p) / d
    lo = Math.max(lo, Math.min(A, B))
    hi = Math.min(hi, Math.max(A, B))
    if (lo > hi) return false
  }
  return true
}

export function roofPlan(pts: Point[], id: number, kind: number, rich: boolean) {
  const poly = outline(pts),
    result: Bay[] = []
  if (poly.length < 3 || poly.length > 360) return result
  const r = random(id * 8983 + 107)
  let turn = 0,
    l = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      m = dist(a, b)
    if (m <= l) continue
    turn = -Math.atan2(b[1] - a[1], b[0] - a[0])
    l = m
  }
  const c = Math.cos(turn),
    s = Math.sin(turn)
  const local = poly.map(([x, z]): Point => [c * x - s * z, s * x + c * z])
  const { x, z, w, d } = extent(local)
  if (w < 7 || d < 7) return result
  const nx = Math.min(rich ? 9 : 4, Math.max(1, Math.floor((w - 2) / 10)))
  const nz = Math.min(rich ? 8 : 4, Math.max(1, Math.floor((d - 2) / 7.8)))
  const pitchX = (w - 2.5) / nx,
    pitchZ = (d - 2.5) / nz
  const mW = Math.min(14, pitchX * 0.79),
    mD = Math.min(11, pitchZ * 0.74)
  const candidates: { u: number; v: number; score: number }[] = []
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const u = x + (i - (nx - 1) / 2) * pitchX,
        v = z + (j - (nz - 1) / 2) * pitchZ
      if (
        !inside(u, v, local) ||
        local.some((a, k) =>
          crosses(a, local[(k + 1) % local.length], u, v, mW * 0.5 + 0.45, mD * 0.5 + 0.45),
        )
      )
        continue
      const score = Math.hypot(u - x, v - z) + r() * (rich ? 11 : 14)
      candidates.push({ u, v, score })
    }
  candidates.sort((a, b) => a.score - b.score)
  const count = rich
    ? Math.min(14, Math.ceil(candidates.length * (0.42 + r() * 0.32)))
    : Math.min(2, candidates.length)
  const mix: Equipment[] =
    kind === 2
      ? ['vent', 'solar', 'vent', 'glass', 'garden']
      : kind === 3
        ? ['vent', 'solar', 'garden', 'glass', 'solar']
        : ['glass', 'garden', 'vent', 'solar', 'solar']
  for (const { u, v } of candidates.slice(0, count)) {
    const k = result.length
    const part = k === 0 && (rich || r() < 0.5) ? 'plant' : mix[Math.floor(r() * mix.length)]
    const scale = part === 'plant' ? 1 : 0.82 + 0.18 * r()
    result.push({ x: c * u + s * v, z: c * v - s * u, w: mW * scale, d: mD * scale, turn, part })
  }
  return result
}
