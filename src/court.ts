import * as T from 'three'
import { Batch, group, part, tau, shine, Surfaces, makeMesh, v, staticMat, sign } from './kit'
import { random } from './geo'
import { glow, wash } from './lighting'
import { court, ellipse, basin, island, nRim, canals, pools, inBridge } from './waterside'

import type { Weather } from './sky'

const [cx, cz] = court
const dark = 0x283438,
  brass = 0xbc823f,
  pearl = 0xe5d8b8,
  clip = 0x4b4742
const lamp = new T.MeshBasicMaterial({ color: 0xffecd3 })
const red = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.31,
  metalness: 0.18,
  side: T.DoubleSide,
})
const aluminum = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.57,
  metalness: 0.085,
  side: T.DoubleSide,
})
function span(u: number, w: number) {
  const x = 19.85 * u * (1 - 0.153 * w * w) + 1.8 * Math.sin(u * Math.PI) * w
  const z = 10.25 * w * (1 - 0.361 * u * u) + 1.08 * Math.sin(u * Math.PI)
  const y =
    7.6 +
    2.61 * Math.cos(4.62 * u + 0.43) +
    6.57 * u ** 4 +
    2.23 * w * w +
    (2.26 * w + 1.02) * Math.sin(4.72 * u)
  return v(cx + x, y, cz + z)
}
const top = v(0, 1, 0)
/** Upright beams with a real web, top and two lips. The section follows the local tangent. */
function blade(
  s: Surfaces,
  sample: (t: number) => T.Vector3,
  n: number,
  w: number,
  h: number,
  dye: number,
  offset = 0,
) {
  const c = new T.Color(dye)
  const rail = [
    [-1, 1],
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  const shades = [0.8, 0.69, 1.04, 1.18]
  let prev = -1
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      o = sample(t),
      d = sample(Math.min(1, t + 0.002))
        .sub(sample(Math.max(0, t - 0.002)))
        .normalize()
    const across = v().crossVectors(top, d).normalize(),
      normal = v().crossVectors(d, across).normalize()
    const next = rail.map(([x, y]) =>
      o
        .clone()
        .addScaledVector(across, w * x * 0.5)
        .addScaledVector(normal, h * y * 0.5 + offset),
    )
    const section = s.pos.length / 3
    for (let r = 0; r < 4; r++) {
      const color = c.clone().multiplyScalar(shades[r])
      const N = [across.clone().negate(), normal.clone().negate(), across, normal][r]
      const p = next[r],
        q = next[r + 1]
      const idx = s.vertex(p.x, p.y, p.z, N.toArray(), t, 0, undefined, color)
      s.vertex(q.x, q.y, q.z, N.toArray(), t, 1, undefined, color)
      if (j) {
        const a = prev + r * 2
        s.ids.push(a, a + 1, idx + 1, a, idx + 1, idx)
      }
    }
    if (j === n || j === 0) {
      let k = 0
      const N = d.clone().multiplyScalar(j ? 1 : -1)
      for (const p of next.slice(0, 4)) k = s.vertex(p.x, p.y, p.z, N.toArray(), 0, 0, undefined, c)
      s.ids.push(k - 3, k - 2, k - 1, k - 3, k - 1, k)
    }
    prev = section
  }
}
function cap(s: Surfaces) {
  const n = 90,
    m = 36
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const u = (i / n) * 1.89 - 0.945,
        w = (j / m) * 1.86 - 0.93
      const p = span(u, w)
      const a = span(u + 0.001, w).sub(p),
        b = span(u, w + 0.001).sub(p)
      const N = v().crossVectors(b, a).normalize()
      const k = s.vertex(
        p.x,
        p.y - 0.072,
        p.z,
        N.toArray(),
        u,
        w,
        undefined,
        new T.Color(0xffefce).multiplyScalar(0.89 + 0.07 * Math.cos(u * 13 + w * 4)),
      )
      if (i && j) s.ids.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1)
    }
}
function column(b: Batch, s: Surfaces, sign: number) {
  const x = cx + sign * 11.46
  b.ao(x, cz, 7.18, 5, 0.164)
  for (const [y, r, h, c] of [
    [0.284, 1.083, 0.36, 0x5c544d],
    [0.501, 0.92, 0.105, 0xb9b5a5],
    [0.581, 0.842, 0.065, 0x4e4442],
    [0.676, 0.77, 0.19, 0xa84623],
  ]) {
    b.shape('disc', c, x, y, cz, r * 2, h, r * 2, 0, 0, 0, shine)
  }
  for (let j = 0; j < 18; j++) {
    const a = (tau * j) / 18,
      xx = x + Math.cos(a) * 0.851,
      zz = cz + Math.sin(a) * 0.851
    b.post(0xc6b18b, xx, 0.573, zz, 0.038, 0.079, shine)
  }
  for (let k = 0; k < 25; k++) {
    const a = (tau * k) / 25,
      c = Math.cos(a),
      z = Math.sin(a)
    const u = sign * 0.606 + 0.321 * c,
      w = 0.76 * z
    const end = span(u, w)
    end.y -= 0.095
    const base = v(x + 0.523 * c, 0.668, cz + 0.523 * z)
    const elbow = base.clone().lerp(end, 0.34)
    elbow.x -= c * 1.37
    elbow.y += 0.54
    elbow.z -= z * 1.82
    const arc = new T.QuadraticBezierCurve3(base, elbow, end)
    const r = k % 5 === 0 ? 0.298 : 0.172
    blade(s, (t) => arc.getPoint(t), 11, r, r * 1.065, k % 5 === 0 ? 0xb3290d : 0xf33811)
    const contact = span(u, w)
    b.bar(0xa53c21, arc.getPoint(0.958).toArray(), contact.toArray(), r * 1.52, 'tube', shine)
    b.ball(0xb44423, contact.x, contact.y - 0.162, contact.z, 0.426, 0.364, 0.424, shine)
    for (const t of [0.11, 0.94]) {
      const p = arc.getPoint(t),
        q = arc.getPoint(t + 0.019)
      b.bar(t > 0.91 ? 0x574a45 : brass, p.toArray(), q.toArray(), r * 1.44, 'tube', shine, false)
    }
  }
}
function bollard(b: Batch, x: number, z: number, h = 0.528) {
  b.post(0x363a3b, x, 0.14 + h * 0.42, z, 0.082, h)
  b.post(0xfde1a2, x, 0.16 + h * 0.77, z, 0.09, h * 0.23, lamp, false)
  b.post(0x443f3b, x, 0.193 + h * 0.9, z, 0.098, 0.051)
  glow(b, x, 0.16 + h * 0.77, z, 1.37, 0xffbc65, 0.92)
  wash(b, x, z, 2.88, 0xffba59, 0.33, 0.151)
  b.ao(x, z, 0.56, 0.53, 0.136)
}
function edges(b: Batch) {
  for (const [x, z, w, d] of canals) {
    for (const k of [-1, 1]) {
      const X = x + k * (w * 0.5 + 0.069),
        Z = z + k * (d * 0.5 + 0.069)
      b.box(0xb8b3a6, X, 0.078, z, 0.231, 0.132, d + 0.336)
      b.box(0x434b4b, X - k * 0.122, 0.114, z, 0.04, 0.058, d)
      b.box(0xb0afa7, x, 0.078, Z, w, 0.132, 0.225)
      b.box(0x494e4d, x, 0.081, Z - k * 0.102, w, 0.074, 0.069)
      for (let p = -d * 0.5 + 0.61; p < d * 0.5; p += 3.26) {
        if (k * x > 0) bollard(b, X, 0.04 + z + p, 0.319)
        else b.box(pearl, X, 0.151, z + p, 0.073, 0.022, 0.516, 0, lamp, false)
      }
    }
  }
  const rim = new Set<string>()
  for (const poly of pools().slice(canals.length)) {
    const left = poly[0],
      a = poly[1],
      p = poly[2],
      right = poly[3]
    b.line(0xaca9a2, a, p, 0.107, 0.43, 0.188, staticMat, true)
    b.line(0xd5cfb9, left, right, 0.164, 0.41, 0.263, staticMat, true)
    for (const pt of [left, right]) {
      const key = pt[0] + '.' + pt[1]
      if (rim.has(key)) rim.delete(key)
      else rim.add(key)
    }
  }
  for (let i = 0; i < nRim; i++) {
    const a = (i * tau) / nRim,
      t = ((i + 1) * tau) / nRim
    const p = ellipse(a, island)
    if (rim.has(p[0] + '.' + p[1])) {
      const q = ellipse(a, basin)
      b.line(dark, p, q, 0.082, 0.117, 0.111)
      b.line(pearl, p, q, 0.139, 0.066, 0.024, lamp)
    }
    if (inBridge(p)) continue
    const a0 = ellipse(a, [island[0] - 0.28, island[1] - 0.28]),
      a1 = ellipse(t, [island[0] - 0.28, island[1] - 0.28])
    if (i % 2 === 0) b.post(clip, a0[0], 0.64, a0[1], 0.043, 1.063, shine)
    for (const h of [0.46, 0.671, 1.093])
      b.line(h > 1 ? brass : 0x839295, a0, a1, h, h > 1 ? 0.103 : 0.039, h > 1 ? 0.073 : 0.038, shine)
    if (i % 3 === 0) bollard(b, ...ellipse(a, [basin[0] + 0.38, basin[1] + 0.38]), 0.414)
  }
  b.shape('disc', 0x5c5148, cx, 0.091, cz, island[0] * 2, 0.073, island[1] * 2)
  for (let j = 0; j <= 126; j++) {
    const x = (j - 63) / 63,
      r = Math.sqrt(Math.max(0, 1 - x * x))
    b.box(
      [0xb37b51, 0xb47d56, 0xaf7a55, 0xab7451][j % 4],
      cx + x * 21.742,
      0.142,
      cz,
      0.341,
      0.035,
      0.225 + r * 23.41,
      0,
      staticMat,
      false,
    )
  }
}
export class Court {
  private accent = new T.MeshBasicMaterial({ color: 0xe7561d, side: T.DoubleSide })
  private lights = new T.MeshBasicMaterial({ color: 0xffdb9a })
  private bellRoot: T.Group
  private bells: T.Group[] = []
  last = -10
  constructor(scene: T.Group, b: Batch) {
    const g = group(scene),
      s = new Surfaces(),
      cloth = new Surfaces(),
      r = random(367)
    const trim = new Surfaces()
    g.name = '木棉水庭'
    edges(b)
    cap(cloth)
    for (let j = -42; j <= 42; j++) {
      const t = j / 42
      const heavy = j % 7 === 0
      const color = [0xd72b13, 0xf73815, 0xec3114, 0xe7240e, 0xf23414][Math.floor(r() * 5)]
      const path = (k: number) => span(t, 2 * k - 1)
      blade(s, path, 30, heavy ? 0.269 : 0.117, heavy ? 0.557 : 0.385, color, heavy ? -0.209 : -0.026)
    }
    for (let j = -6; j <= 6; j++) {
      const t = j / 6
      const heavy = j % 3 === 0
      const path = (k: number) => span(2 * k - 1, t)
      blade(
        s,
        path,
        86,
        heavy ? 0.269 : 0.152,
        heavy ? 0.364 : 0.207,
        heavy ? 0xb03016 : 0xbd592c,
        heavy ? -0.265 : -0.195,
      )
      if (heavy) blade(trim, path, 86, 0.094, 0.059, 0xffffff, -0.465)
      if (heavy)
        for (let i = 0; i < 22; i++) {
          const pos = path((i + 0.5) / 22)
          b.post(dark, pos.x, pos.y - 0.505, pos.z, 0.093, 0.181)
          if (i % 2 === 0) glow(b, pos.x, pos.y - 0.624, pos.z, 2.35, 0xff954d, 0.75)
          b.post(0xffd28b, pos.x, pos.y - 0.603, pos.z, 0.079, 0.041, this.lights, false)
        }
    }
    column(b, s, -1)
    column(b, s, 1)
    makeMesh(g, s.build(), red)
    makeMesh(g, trim.build(), this.accent, false, false)
    for (const d of [-1, 1]) {
      wash(b, cx + d * 11, cz, 13.1, 0xff631f, 0.53, 0.179)
      glow(b, cx + d * 11, 1.1, cz, 8, 0xff6329, 0.715)
    }
    wash(b, cx, cz, 9.5, 0xffc889, 0.31, 0.18)
    makeMesh(g, cloth.build(), aluminum)
    b.ao(cx, cz, 7.1, 7.1, 0.17)
    this.bellRoot = group(g, cx, 0, cz)
    for (const [y, diam, h, c] of [
      [0.269, 3.34, 0.216, 0x454144],
      [0.43, 3.07, 0.137, brass],
      [0.567, 2.86, 0.181, 0x954223],
      [0.695, 2.73, 0.084, pearl],
    ]) {
      b.shape('disc', c, cx, y, cz, diam, h, diam)
    }
    b.post(brass, cx, 2.322, cz, 0.163, 3.38, shine)
    for (const y of [0.89, 3.95]) {
      part(
        this.bellRoot,
        new T.TorusGeometry(1.26, 0.052, 8, 64),
        brass,
        [0, y, 0],
        [1, 1, 1],
        [Math.PI / 2, 0, 0],
      )
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6
        b.bar(brass, [cx, y, cz], [cx + 1.26 * Math.cos(a), y, cz + 1.26 * Math.sin(a)], 0.065)
      }
    }
    for (let j = 0; j < 18; j++) {
      const a = (tau * j) / 18,
        h = 1.11 + j * 0.071
      const arm = group(this.bellRoot, 1.23 * Math.cos(a), 3.938, 1.23 * Math.sin(a))
      part(arm, 'tube', dark, [0, -0.168, 0], [0.021, 0.336, 0.021])
      part(arm, 'tube', j % 3 ? 0xcf8541 : 0xf6c978, [0, -0.362 - h * 0.5, 0], [0.131, h, 0.131])
      part(arm, 'tube', this.lights, [0, -0.354 - h, 0], [0.151, 0.082, 0.151])
      this.bells.push(arm)
    }
    b.box(0x5e4833, cx, 0.468, cz + 1.503, 1.734, 0.468, 0.326)
    sign(
      g,
      '木 棉 水 庭',
      [cx, 0.472, cz + 1.674],
      1.675,
      0.422,
      '#3f372e',
      '#fff3d0',
      0,
      'KAPOK   /   CHIMES',
    )
  }
  update(t: number, sky: Weather) {
    const str = Math.max(0, 1 - (t - this.last) / 5)
    const n = Math.min(1, sky.level + 0.325 * sky.warm)
    red.emissive.setRGB(0.018 + 0.209 * n, 0.002 + 0.012 * n, 0.001 + 0.003 * n)
    aluminum.emissive.setRGB(0.082 + 0.25 * n, 0.05 + 0.121 * n, 0.026 + 0.064 * n)
    this.accent.color.set(0xd94018).lerp(new T.Color(0xffd377), n)
    if (str > 0.05) this.accent.color.setHSL((t * 0.24 + 0.23) % 1, 0.83, 0.679)
    this.lights.color.set(0xffdfae).lerp(new T.Color(0xffb461), sky.level)
    if (str > 0) this.lights.color.setHSL((t * 0.24) % 1, 0.8, 0.71)
    this.bells.forEach((a, j) => {
      a.rotation.x = (0.014 + str * 0.187) * Math.sin(t * 3.18 + j * 0.48)
      a.rotation.z = (0.011 + str * 0.186) * Math.cos(t * 3.02 + j * 0.46)
    })
  }
}
