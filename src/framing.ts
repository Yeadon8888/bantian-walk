import { solidHeight, extent, type District } from './geo'
import { clamp, type Space } from './space'
import type { View } from './places'

/** Fit the roofs and the street at their feet in one view, with room for the HUD.
 * Local metres, +Z south. Try multiple bearings to avoid shooting through a facade. */
export function districtView(map: District, space: Space, aspect: number, target?: number): View {
  const candidates = []
  for (const f of map.ways) {
    if ((!f.t.building && !(f.t['building:part'] && f.t.height)) || f.pts.length < 3) continue
    const { x, z, w, d } = extent(f.pts)
    const distance = Math.hypot(x, z)
    if (
      (target === undefined ? distance > 248 : f.id !== target) ||
      Math.min(w, d) < 0.2 ||
      Math.max(w, d) > 430
    )
      continue
    const height = solidHeight(f)
    if (height > 0) candidates.push({ x, z, w, d, height, weight: height / (1 + (distance / 265) ** 2) })
  }
  candidates.sort((a, b) => b.weight - a.weight)
  const lead = candidates[0]
  const cluster = candidates
    .filter((f) => f.height >= lead.height * 0.76 && Math.hypot(f.x - lead.x, f.z - lead.z) < 179)
    .slice(0, 10)
  const peak = Math.max(0, ...cluster.map((f) => f.height))
  const focus = target !== undefined ? 1 : clamp((peak - 45) / 85, 0, 1)
  const cx = (focus * cluster.reduce((s, f) => s + f.x, 0)) / Math.max(1, cluster.length)
  const cz = (focus * cluster.reduce((s, f) => s + f.z, 0)) / Math.max(1, cluster.length)
  const corners: number[][] = []
  for (const f of cluster) {
    for (const dx of [-1, 1])
      for (const dz of [-1, 1])
        for (const y of [0, f.height + 4]) corners.push([f.x + (dx * f.w) / 2, y, f.z + (dz * f.d) / 2])
  }
  if (focus < 1) corners.push([0, 0, 0], [0, Math.max(20, peak), 0])
  const radius = lead ? Math.max(lead.w, lead.d) * 0.5 : 0
  const cameraY = clamp(peak * 0.59, target === undefined ? 117 : Math.min(59, 14 + radius * 0.7), 586)
  const preferred =
    target === undefined
      ? clamp(peak * 1.05 + 22, 235, 660)
      : clamp(Math.max(peak * 1.04 + radius, (2.6 * radius) / Math.min(1, aspect)), 65, 660)
  let minCost = Infinity,
    result: View | undefined
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16 - 0.318
    const ux = -Math.sin(a),
      uz = -Math.cos(a)
    const [x0, z0, x1, z1] = space.bounds
    const maxDistance = Math.min(
      ux > 0 ? (cx - x0 - 7) / ux : (x1 - cx - 7) / -ux,
      uz > 0 ? (cz - z0 - 7) / uz : (z1 - cz - 7) / -uz,
    )
    if (maxDistance < 38) continue
    for (const distance of new Set([
      Math.min(preferred, maxDistance),
      Math.min(preferred * 1.25, maxDistance),
      Math.min(preferred * 0.82, maxDistance),
    ])) {
      const x = cx - ux * distance,
        z = cz - uz * distance
      if (space.hit(x, z, 4, cameraY - 6)) continue
      const samples = corners.map(([px, y, pz]) => ({
        depth: (px - x) * ux + (pz - z) * uz,
        rise: y - cameraY,
        side: (px - x) * uz - (pz - z) * ux,
      }))
      if (samples.some((p) => p.depth <= 1)) continue
      const elevations = samples.map((p) => Math.atan2(p.rise, p.depth))
      const top = Math.max(...elevations),
        bottom = Math.min(...elevations)
      const tilt = (bottom + top) * 0.5 - (aspect < 0.83 ? 0.035 * (top - bottom) : 0)
      const c = Math.cos(tilt),
        s = Math.sin(tilt)
      let slope = 0
      for (const p of samples) {
        const d = p.depth * c + p.rise * s
        if (d <= 0) {
          slope = Infinity
          break
        }
        slope = Math.max(
          slope,
          Math.abs(p.rise * c - p.depth * s) / ((aspect < 0.83 ? 0.718 : 0.79) * d),
          Math.abs(p.side) / (0.83 * aspect * d),
        )
      }
      const fov = (Math.atan(slope) * 360) / Math.PI
      const view = clamp(fov, 58, 89)
      let cost =
        Math.abs(distance / preferred - 1) * 12 +
        Math.abs(view - 66) * 0.24 +
        Math.max(0, fov - 86) * 6 +
        (1 - Math.cos(a + 0.318)) * 4
      if (cost >= minCost) continue
      for (let k = 0.08; k < 0.8; k += 0.07) {
        if (
          space.hit(
            x + ux * distance * k,
            z + uz * distance * k,
            2,
            cameraY + (peak * 0.36 - cameraY) * k,
          )
        ) {
          cost += 24
          break
        }
      }
      if (cost >= minCost) continue
      minCost = cost
      result = [x, cameraY, z, cx, cameraY + Math.tan(tilt) * distance, cz, view]
    }
  }
  if (result) return result
  const [x, z] = space.safe([0, 0], 0.8, 390)
  return [x, cameraY, z, x, 0, z - 32, 74]
}
