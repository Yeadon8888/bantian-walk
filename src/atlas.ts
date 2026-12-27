import { type Point, type District, roadWidth, random, building } from './geo'
import { type City, type Zone, type Spot } from './places'
import { Space, rect, ring, hallEdge } from './space'
import { boardwalk, shorePath, rails } from './shore'
import { pools } from './waterside'

type Ctx = CanvasRenderingContext2D
export const pointOnSheet = (p: Point, o: Point, s: number, w: number, h: number): Point => [
  (p[0] - o[0]) * s + w * 0.5,
  (p[1] - o[1]) * s + h * 0.5,
]
export class Atlas {
  base = document.createElement('canvas')
  extent: [number, number, number, number]
  scale: number
  constructor(
    public data: District,
    public city: City,
    public zone: Zone,
    public space: Space,
  ) {
    const out = zone === 'outside'
    const [x0, z0, x1, z1] = (this.extent = out ? data.bounds : space.bounds)
    const k = (this.scale = (out ? 2560 : 996) / Math.max(x1 - x0, z1 - z0))
    const c = this.base
    c.width = Math.ceil((x1 - x0) * k)
    c.height = Math.ceil((z1 - z0) * k)
    const g = c.getContext('2d')!
    g.fillStyle = out ? (city === 'bantian' ? '#c5d9ad' : '#e1d7b7') : '#e0e1d4'
    g.fillRect(0, 0, c.width, c.height)
    g.scale(k, k)
    g.translate(-x0, -z0)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    const path = (p: Point[]) => {
      g.beginPath()
      p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)))
    }
    const fill = (p: Point[], color: string, stroke?: string, width = 0.56) => {
      path(p)
      g.closePath()
      g.fillStyle = color
      g.fill()
      if (stroke) {
        g.lineWidth = width
        g.strokeStyle = stroke
        g.stroke()
      }
    }
    const line = (p: Point[], color: string, width: number) => {
      path(p)
      g.strokeStyle = color
      g.lineWidth = width
      g.stroke()
    }
    if (!out) {
      for (const obj of space.solids) fill(obj.p, '#949c8e', '#858272', 0.037)
      return
    }
    const r = random(78)
    for (const f of data.ways) {
      if (f.t.natural === 'wood' || f.t.leisure === 'park' || f.t.landuse === 'forest')
        fill(f.pts, '#a9c993')
      else if (f.t.landuse) fill(f.pts, '#e6e1c8')
    }
    if (city === 'bantian') {
      fill(rect(-2, 70, 278, 278), '#e3ddcd')
      fill(rect(-8, 83, 225, 14), '#fbf4de')
      fill(rect(0, 76, 29, 266), '#faf1e1')
      fill(rect(-109, 4, 51, 115), '#c5d7ad')
      fill(rect(98, 171, 62, 73), '#b9cf9c')
      for (const i of [-1, 1]) fill(rect(115.7 * i, 4, 19, 73), '#c4a189', '#f4f0e6')
      fill(ring(0, 74, 8, 8, 40), '#7dbfd4', '#eee9d6', 1.5)
      for (const p of pools()) fill(p, '#61adc0')
      fill(ring(65, 115, 21.7, 11.7, 40), '#bb795c', '#f8ede3', 0.96)
      fill(
        Array.from({ length: 76 }, (_, i) => hallEdge((i * Math.PI) / 38)),
        '#c79377',
        '#fff9ef',
        1.4,
      )
    }
    const count = city === 'bantian' ? 11050 : 1402
    for (let i = 0; i < count; i++) {
      const x = x0 + r() * (x1 - x0),
        z = z0 + r() * (z1 - z0)
      if (city === 'bantian' && x > -150 && x < 130 && z > -79 && z < 219) continue
      g.fillStyle = 'rgba(94, 146, 82, ' + (0.04 + r() * 0.19) + ')'
      g.beginPath()
      g.arc(x, z, 1.4 + r() * 6.3, 0, Math.PI * 2)
      g.fill()
    }
    for (const f of data.ways) if (f.t.natural === 'water') fill(f.pts, '#6badc5', '#b0d1bc', 2)
    for (const f of data.ways) {
      const w = roadWidth(f.t)
      if (!w) continue
      line(f.pts, '#c0bda7', w + 1.88)
    }
    for (const f of data.ways) {
      const w = roadWidth(f.t)
      if (w) line(f.pts, '#fff9e7', w + 0.58)
    }
    for (const f of data.ways) {
      if ((!f.t.building && !f.t['building:part']) || building(f).height === 0) continue
      const { height } = building(f)
      const tint =
        height > 260 ? '#bb7958' : height > 77 ? '#c79a7e' : height > 32 ? '#d4aa90' : '#d9bda4'
      fill(f.pts, tint, '#f2ece1', 1.09)
    }
    if (city === 'bantian') {
      line(shorePath, '#fff4d2', 5.5)
      fill(boardwalk, '#d2986c', '#fff3d5', 1.2)
      line(rails, '#835836', 0.95)
    }
    for (const solid of space.solids) {
      const { x, z } = solid.b
      if (solid.name === '星廊顶棚') fill(solid.p, '#84afbb')
      if (['棕榈树', '行道树', '花坛'].includes(solid.name)) {
        if (solid.name === '花坛') fill(solid.p, '#85a471')
        else fill(ring(x, z, 2.94, 2.94, 8), '#85af75')
      }
    }
  }
  draw(
    g: Ctx,
    w: number,
    h: number,
    origin: Point,
    scale: number,
    player: Point,
    angle: number,
    route: Point[],
    markers: Spot[] = [],
    visited = new Set<string>(),
    focus = '',
    mini = false,
  ) {
    const map = (p: Point) => pointOnSheet(p, origin, scale, w, h)
    const a = map([this.extent[0], this.extent[1]])
    g.save()
    g.fillStyle = this.city === 'dubai' ? '#dfd9b8' : '#c3d5ad'
    g.fillRect(0, 0, w, h)
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'medium'
    g.drawImage(
      this.base,
      a[0],
      a[1],
      (this.base.width * scale) / this.scale,
      (this.base.height * scale) / this.scale,
    )
    if (route.length) {
      g.beginPath()
      g.moveTo(...map(player))
      route.forEach((p) => g.lineTo(...map(p)))
      g.lineJoin = 'round'
      g.lineCap = 'round'
      g.lineWidth = mini ? 7 : 8
      g.strokeStyle = '#fff8f1'
      g.stroke()
      g.lineWidth = mini ? 3.7 : 4
      g.strokeStyle = '#207d92'
      g.stroke()
    }
    for (let i = 0; i < markers.length; i++) {
      const spot = markers[i],
        x = map(spot.at),
        active = spot.id === focus
      if (mini) {
        g.fillStyle = visited.has(spot.id) ? '#327166' : '#f5faf3'
        g.beginPath()
        g.arc(x[0], x[1], 4.1, 0, Math.PI * 2)
        g.fill()
      } else {
        g.beginPath()
        g.arc(x[0], x[1], active ? 16 : 12.4, 0, Math.PI * 2)
        g.fillStyle = active ? '#d77d36' : visited.has(spot.id) ? '#20746e' : '#2c4b53'
        g.fill()
        g.strokeStyle = '#fffdf6'
        g.lineWidth = active ? 2.8 : 1.55
        g.stroke()
        g.fillStyle = '#fff'
        g.font = '700 ' + (active ? 13 : 11) + 'px system-ui'
        g.textBaseline = 'middle'
        g.textAlign = 'center'
        g.fillText(String(i + 1), x[0], x[1] + 0.54)
      }
    }
    const [px, pz] = map(player)
    g.translate(px, pz)
    g.rotate(angle)
    const rr = mini ? 100 : 72
    const light = g.createRadialGradient(0, 0, 6, 0, 0, rr)
    light.addColorStop(0, '#3993e9a6')
    light.addColorStop(1, '#3993e900')
    g.fillStyle = light
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, rr, -Math.PI * 0.73, -Math.PI * 0.27)
    g.closePath()
    g.fill()
    g.beginPath()
    g.moveTo(0, -18)
    g.lineTo(12, 12.5)
    g.lineTo(0, 8)
    g.lineTo(-12, 12.5)
    g.closePath()
    g.shadowBlur = 5
    g.shadowColor = '#233c4b9e'
    g.shadowOffsetY = 2
    g.lineJoin = 'round'
    g.strokeStyle = '#fffffc'
    g.lineWidth = 6
    g.stroke()
    g.shadowBlur = 0
    g.shadowOffsetY = 0
    g.fillStyle = '#236aad'
    g.fill()
    g.restore()
  }
}
