import * as T from 'three'
import { type District, random, type Point } from './geo'
import { trafficLoops, DriverLine } from './lanes'
import { Copies, Detail, detailMaterial } from './detail'
import { tau, v, shade } from './kit'
import type { Weather } from './sky'

const body = -1,
  glass = 0x1d3446,
  chrome = 0xbdc6c7,
  dark = 0x202a33,
  light = 0xfaefff,
  red = 0xe8322d
function car(tall: boolean, far = false) {
  const c = new Detail()
  const rear = tall ? -2.34 : -2.248,
    top = tall ? 1.793 : 1.456,
    base = tall ? 1.05 : 0.919
  c.loft(
    body,
    [
      [0.175, 0.826, rear + 0.151, 2.09, 0.33],
      [0.281, 0.889, rear + 0.022, 2.239, 0.29],
      [0.58, 0.924, rear, 2.293, 0.301],
      [0.726, 0.924, rear, 2.28, 0.31],
      [base, 0.881, rear + 0.096, 1.371, 0.215],
      [base + 0.023, 0.854, rear + 0.16, 1.118, 0.237],
    ],
    3,
  )
  const start = tall ? rear + 0.213 : -1.796,
    end = tall ? rear + 0.423 : -1.209
  c.loft(
    glass,
    [
      [base - 0.096, 0.874, start, 1.343, 0.194],
      [base + 0.03, 0.837, start + 0.05, 1.226, 0.237],
      [top - 0.171, 0.765, end - 0.203, 0.61, 0.19],
      [top - 0.064, 0.675, end, 0.426, 0.197],
    ],
    3,
  )
  c.loft(
    body,
    [
      [top - 0.086, 0.72, end - 0.148, 0.427, 0.19],
      [top - 0.028, 0.693, end - 0.099, 0.377, 0.186],
      [top, 0.605, end + 0.034, 0.268, 0.212],
    ],
    3,
  )
  c.add('box', 0x15232d, 0, 0.222, 2.081, 1.624, 0.081, 0.286)
  c.add('box', chrome, 0, 0.67, 2.29, 0.983, 0.026, 0.025)
  c.add('box', dark, 0, 0.348, 2.245, 1.244, 0.257, 0.08)
  c.add('box', dark, 0, 0.253, rear + 0.022, 1.323, 0.1, 0.16)
  c.add('box', 0x57cb88, 0, 0.455, 2.286, 0.478, 0.159, 0.035)
  c.add('box', 0x53bb77, 0, 0.482, rear - 0.008, 0.477, 0.168, 0.031)
  for (const sign of [-1, 1]) {
    c.add('box', 0x243343, 0.66 * sign, 0.678, 2.254, 0.47, 0.157, 0.095, 0, 0.34 * sign, -0.055 * sign)
    c.add(
      'box',
      light,
      0.652 * sign,
      0.681,
      2.273,
      0.418,
      0.102,
      0.077,
      0,
      0.36 * sign,
      -0.052 * sign,
      1.46,
    )
    c.add(
      'box',
      red,
      0.657 * sign,
      0.703,
      rear + 0.023,
      0.435,
      0.148,
      0.057,
      0,
      -0.251 * sign,
      0.059 * sign,
      1.53,
    )
    if (!far) {
      c.bar(body, [0.826 * sign, base - 0.016, 1.174], [0.665 * sign, top - 0.069, 0.34], 0.072)
      c.bar(body, [0.835 * sign, base, start + 0.054], [0.649 * sign, top - 0.072, end + 0.041], 0.14)
      c.bar(dark, [0.874 * sign, base - 0.061, -0.314], [0.684 * sign, top - 0.059, -0.421], 0.092, 'box')
      c.add('box', chrome, 0.885 * sign, base - 0.115, -0.328, 0.037, 0.036, 2.823)
      c.add('box', dark, 0.877 * sign, 0.211, 0, 0.059, 0.094, 2.66)
      for (const z of [-1.009, -0.01])
        c.add('box', chrome, 0.927 * sign, base - 0.237, z, 0.054, 0.048, 0.187)
      c.add('rounded', body, 0.948 * sign, base + 0.081, 0.841, 0.263, 0.119, 0.142, 0, 0.165 * sign)
      c.add('box', glass, 0.966 * sign, base + 0.086, 0.779, 0.194, 0.075, 0.04, 0, 0.171 * sign)
      if (tall)
        c.bar(chrome, [0.561 * sign, top + 0.068, end + 0.072], [0.561 * sign, top + 0.068, 0.189], 0.047)
      for (const z of [-1.476, 1.482]) {
        c.add('post', dark, sign * 0.924, 0.36, z, 0.72, 0.048, 0.72, 0, 0, Math.PI / 2)
      }
    }
  }
  c.add('box', red, 0, 0.737, rear - 0.019, 0.946, 0.048, 0.027, 0, 0, 0, 0.97)
  if (!far)
    for (let j = 0; j < 3; j++) c.add('box', chrome, 0, 0.272 + j * 0.065, 2.293, 1.13, 0.02, 0.019)
  return c.get()
}
function wheel(far = false) {
  const c = new Detail()
  c.add('post', 0x191b22, 0, 0, 0, 0.68, 0.227, 0.68, 0, 0, Math.PI / 2)
  if (!far) {
    c.add('post', 0x7c8a94, 0, 0, 0, 0.474, 0.232, 0.474, 0, 0, Math.PI / 2)
    c.add('post', 0x27343e, 0, 0, 0, 0.413, 0.25, 0.413, 0, 0, Math.PI / 2)
    for (let i = 0; i < 4; i++) c.add('box', 0xbec6cc, 0, 0, 0, 0.267, 0.422, 0.053, (Math.PI * i) / 4)
    c.add('post', 0x657079, 0, 0, 0, 0.095, 0.294, 0.095, 0, 0, Math.PI / 2)
  }
  return c.get()
}
const colors = [
  0xf5f7ef, 0x405162, 0x1a3038, 0x9abfd5, 0xedeeee, 0x454750, 0x3a83ab, 0xa5312c, 0xdde4e5, 0x32716b,
  0xc6cfd8, 0xffecd9,
]

/** Scenery only. Both loops follow OSM lane geometry. No network traffic feeds. */
export class Traffic {
  routes
  drivers: DriverLine[] = []
  layers: Copies[] = []
  cars: { route: number; index: number; paint: number; tall: boolean }[] = []
  constructor(map: District, scene: T.Group, sky: Weather) {
    const routes = (this.routes = trafficLoops(map))
    if (!routes.length) return
    const mat = detailMaterial(sky, true)
    const r = random(55210)
    const n = 26
    for (let i = 0; i < routes.length; i++) {
      const offsets: number[] = []
      for (let j = 0; j < n; j++) {
        offsets.push(((j + r() * 0.628 + 0.12) * routes[i].length) / n)
        this.cars.push({
          route: i,
          index: j,
          paint: colors[Math.floor(r() * colors.length)],
          tall: r() > 0.683,
        })
      }
      this.drivers.push(new DriverLine(routes[i], offsets, i ? 9.288 : 8.63))
    }
    for (const far of [false, true]) {
      for (const high of [false, true])
        this.layers.push(
          new Copies(
            scene,
            car(high, far),
            mat,
            n * routes.length,
            '雅星路 · ' + (high ? '休旅车' : '电车'),
            !far,
          ),
        )
      this.layers.push(new Copies(scene, wheel(far), mat, n * routes.length * 4, '车轮', false))
    }
    const contact = shade.clone()
    contact.opacity = 0.685
    contact.color.set(0x0a1117)
    this.layers.push(
      new Copies(
        scene,
        new T.PlaneGeometry(3.77, 7.31).rotateX(-Math.PI / 2),
        contact,
        n * routes.length,
        '车底接触投影',
        false,
      ),
    )
  }
  update(dt: number, point: T.Vector3, quality: number, player?: Point) {
    this.drivers.forEach((d) => d.step(dt, player))
    this.layers.forEach((l) => l.reset())
    const base = new T.Matrix4(),
      turn = new T.Matrix4(),
      wp = new T.Matrix4()
    const offset = v()
    for (const o of this.cars) {
      const meters = this.drivers[o.route].progress[o.index]
      const { x, z, yaw } = this.routes[o.route].get(meters)
      const d = Math.hypot(x - point.x, z - point.z, point.y)
      if (d > 735 || d < 2.09) continue
      const far = d > (quality === 0 ? 62 : 122),
        off = far ? 3 : 0
      base.makeRotationY(yaw).setPosition(x, 0.066, z)
      this.layers[off + Number(o.tall)].add(base, o.paint)
      if (d < 328) this.layers[6].add(wp.copy(base).setPosition(x, 0.074, z))
      if (d < 338) {
        turn.makeRotationX((meters / 0.34) % tau)
        for (const sx of [-0.896, 0.896])
          for (const sz of [-1.476, 1.482]) {
            wp.copy(turn).setPosition(offset.set(sx, 0.343, sz))
            this.layers[off + 2].add(wp.premultiply(base))
          }
      }
    }
    this.layers.forEach((layer) => layer.update())
  }
}
