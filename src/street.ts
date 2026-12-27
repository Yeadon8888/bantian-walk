import * as T from 'three'
import { type Point, type District } from './geo'
import { Batch, group, sign, part, ribbon, paint, ink, bloom, staticMat, shadow, tau } from './kit'
import { Space, dist, mix, angleDiff } from './space'
import { stars, type City, type Spot } from './places'
import { glow, wash } from './lighting'
import { lakeBird, lakeView, waterfront, promenade } from './dubai'
import { Plaza } from './fountain'
import type { AudioBus } from './soundtrack'
import { glint } from './doll'
import { type Garden } from './garden'
import type { Weather } from './sky'
const ivory = 0xfff1cf,
  yellow = 0xffc14c,
  iron = 0x264054,
  orange = 0xf97036
const glass = new T.MeshStandardMaterial({
  color: 0x99dbf4,
  roughness: 0.18,
  transparent: true,
  opacity: 0.38,
  depthWrite: false,
  side: T.DoubleSide,
})
const lampMat = new T.MeshBasicMaterial({ color: 0xffefa8 })
function bench(b: Batch, s: Space, x: number, z: number, turn = 0) {
  const c = Math.cos(turn),
    d = Math.sin(turn)
  const q = (u: number, w: number) => [x + c * u + d * w, z + c * w - d * u] as Point
  for (const side of [-1, 1]) {
    const [a, k] = q(side * 1.01, -0.26)
    b.box(iron, a, 0.51, k, 0.078, 1.02, 0.09, turn)
    for (const m of [-0.256, 0.256]) {
      const [cx, cz] = q(side * 1.01, m)
      b.box(iron, cx, 0.246, cz, 0.084, 0.49, 0.082, turn)
    }
  }
  for (let j = 0; j < 5; j++) {
    const [u, w] = q(0, j * 0.143 - 0.286)
    b.box(0xbd733b, u, 0.504, w, 2.65, 0.084, 0.127, turn)
  }
  for (let j = 0; j < 3; j++) {
    const [u, w] = q(0, -0.25 - j * 0.024)
    b.box(0xcb834e, u, 0.69 + j * 0.144, w, 2.62, 0.124, 0.075, turn)
  }
  b.ao(x, z, 4, 1.72, 0.087, turn)
  s.block(x, z, 2.62, 0.72, 1.16, '长椅', turn)
}
function lamp(b: Batch, x: number, z: number, h = 5.6, arm = 0) {
  b.post(iron, x, h * 0.5, z, 0.078, h)
  b.post(iron, x, 0.35, z, 0.165, 0.7)
  b.post(0xd9b570, x, 0.84, z, 0.099, 0.14)
  if (arm) {
    b.bar(iron, [x, h - 0.22, z], [x + arm * 1.55, h + 0.58, z], 0.13)
    b.soft(0x4a5860, x + arm * 1.79, h + 0.61, z, 1.38, 0.17, 0.65)
    b.box(0xffffff, x + arm * 1.79, h + 0.513, z, 1.15, 0.059, 0.53, 0, lampMat, false)
  } else {
    b.post(iron, x, h - 0.12, z, 0.219, 0.155)
    b.shape('tube', 0xffffff, x, h + 0.19, z, 0.4, 0.53, 0.4, 0, 0, 0, lampMat, false)
    b.shape('cone', iron, x, h + 0.55, z, 0.67, 0.274, 0.67)
  }
  const lightX = x + arm * 1.79
  glow(b, lightX, h + (arm ? 0.43 : 0.2), z, arm ? 4.3 : 3.65, 0xffc86f, 0.86)
  wash(b, lightX, z, arm ? 16 : 13, 0xffc178, 0.268)
  b.ao(x, z, 0.96)
}
function wayfinding(scene: T.Group, b: Batch, x: number, z: number, labels: string[], turn = 0) {
  b.post(0x254653, x, 1.713, z, 0.097, 3.42)
  b.post(0xd3933d, x, 0.337, z, 0.142, 0.67)
  b.ball(0xf5bd53, x, 3.575, z, 0.33)
  labels.forEach((l, i) => {
    const h = 3.165 - 0.43 * i
    const c = ['#1b746e', '#275067', '#c45432'][i]
    b.box(c, x, h, z, 2.31, 0.395, 0.112, turn)
    sign(
      scene,
      l,
      [x + 0.122 * Math.sin(turn), h, z + 0.122 * Math.cos(turn)],
      2.29,
      0.39,
      c,
      '#fff3db',
      turn,
    )
    sign(
      scene,
      l.replaceAll('→', '!').replaceAll('←', '→').replaceAll('!', '←'),
      [x - 0.122 * Math.sin(turn), h, z - 0.122 * Math.cos(turn)],
      2.29,
      0.39,
      c,
      '#fff3db',
      turn + Math.PI,
    )
  })
}
function metro(scene: T.Group, b: Batch, s: Space, x: number, z: number, id: string, label = true) {
  const pink = 0xc74d7b
  s.block(x, z, 5.96, 8.61, 3.46, '雅宝站')
  b.box(0x31505a, x, 0.19, z, 6, 0.32, 8.8)
  b.box(0xb4cacf, x, 3.54, z, 6.41, 0.235, 9)
  for (let k = -2; k <= 2; k++) b.box(0x5ba8b3, x + 1.22 * k, 3.68, z, 1.1, 0.052, 8.62)
  for (const side of [-1, 1]) {
    const u = x + side * 2.945
    b.box(0xc8d2ce, u, 0.448, z, 0.256, 0.826, 8.84)
    for (let i = -4; i <= 4; i += 2) b.box(0x486168, u, 1.94, z + i, 0.12, 3.02, 0.11)
    b.box(0x89acb9, u, 3.24, z, 0.12, 0.37, 8.83)
    part(scene, 'cube', glass, [u, 1.968, z], [0.065, 2.67, 8.56], [0, 0, 0], false)
    b.bar(iron, [u - side * 0.341, 1.12, z + 4.38], [u - side * 0.341, 0.21, z + 0.13], 0.089)
    b.box(iron, u - side * 0.341, 0.58, z + 4.38, 0.073, 1.08, 0.075)
  }
  b.box(0x0f293b, x, 0.51, z - 1.25, 5.67, 0.12, 5.35)
  b.box(0x2c4451, x, 1.78, z - 4.215, 6, 3.124, 0.176)
  b.box(0x28635d, x, 3.046, z + 4.373, 6.01, 0.846, 0.175)
  b.box(pink, x, 2.624, z + 4.375, 6, 0.091, 0.184)
  for (let i = 0; i < 3; i++)
    b.box(0xb1b9b3, x, 0.331 - i * 0.056, z + 3.55 + i * 0.43, 5.52, 0.132, 0.42)
  b.box(0xffbf39, x, 0.115, z + 4.26, 5.21, 0.042, 0.19)
  b.post(0x17485b, x + 3.86, 1.78, z + 3.8, 0.171, 3.55)
  b.soft(0x158371, x + 3.86, 3.34, z + 3.8, 1.41, 1.32, 0.38)
  wash(b, x, z + 5, 12, 0xe7fcff, 0.28)
  for (const zz of [-2, 1, 3]) b.box(0xffefdc, x, 3.36, z + zz, 4.94, 0.049, 0.21, 0, lampMat, false)
  b.ao(x, z, 9.5, 13.4)
  if (!label) return
  sign(
    scene,
    '10    雅宝    ' + id + '  口',
    [x, 3.02, z + 4.474],
    5.97,
    0.83,
    '#125452',
    '#ffffff',
    0,
    'Yabao    /    Line 10   ·   Exit ' + id,
    '#f07499',
  )
  sign(scene, id, [x + 3.86, 3.34, z + 4.001], 1.37, 1.24, '#158371')
  sign(
    scene,
    '地铁  10 号线',
    [x, 2.41, z - 4.117],
    4.17,
    0.92,
    '#2b3a50',
    '#fff7d5',
    0,
    'SHENZHEN METRO',
  )
}
function booth(
  scene: T.Group,
  b: Batch,
  s: Space,
  x: number,
  z: number,
  flavor: number,
  label: string,
  eng: string,
) {
  const color = [orange, 0x179b85, 0xc95461, 0x3178bd, 0xf2ac35][flavor]
  const brand = ['#ad431b', '#126353', '#a43951', '#1f557d', '#a8601e'][flavor]
  b.soft(0xf2d49a, x, 1.635, z, 5.9, 3.18, 3.1)
  b.box(0x69412c, x, 1.815, z + 1.562, 5.33, 1.66, 0.127)
  b.box(0x462e26, x, 2.33, z + 1.643, 5.41, 0.125, 0.181)
  b.soft(color, x, 0.569, z + 1.697, 5.71, 0.96, 0.39)
  b.soft(0xffefcc, x, 1.114, z + 1.85, 6.05, 0.143, 0.993)
  b.box(color, x, 3.31, z, 6.31, 0.32, 3.56)
  for (let j = -6; j <= 6; j++) {
    const u = x + 0.472 * j
    const c = j % 2 === 0 ? color : ivory
    b.shape('cube', c, u, 2.811, z + 2.127, 0.474, 0.129, 1.534, 0.352, 0, 0)
    b.shape('tube', c, u, 2.487, z + 2.854, 0.461, 0.104, 0.37, Math.PI / 2, 0, 0, bloom)
    b.box(c, u, 2.547, z + 2.83, 0.47, 0.154, 0.141)
  }
  for (const dir of [-1, 1]) {
    b.post(0xd89451, x + dir * 2.75, 1.56, z + 2.064, 0.063, 2.95)
    b.post(iron, x + dir * 2.75, 0.13, z + 2.07, 0.13, 0.22)
  }
  b.soft(brand, x, 3.79, z + 0.52, 5.1, 1.04, 0.42)
  sign(scene, label, [x, 3.793, z + 0.747], 5, 0.983, brand, '#fff8dc', 0, eng)
  sign(scene, '手作    ·    今日限定', [x, 0.636, z + 1.911], 2.68, 0.512, brand, '#ffe7bb')
  for (let j = 0; j < 13; j++) {
    const u = x - 2.25 + 0.37 * j
    const c = [0xdf5442, 0xffcc51, 0x95cd93, ivory][j % 4]
    b.post(c, u, 1.893, z + 1.747, 0.119, 0.36)
    b.post(0xe6d8c3, u, 2.098, z + 1.747, 0.129, 0.075)
  }
  for (let j = 0; j < 6; j++)
    b.ball(
      j % 2 ? yellow : color,
      x - 1.58 + (j % 3) * 0.35,
      1.306,
      z + 1.864 + Math.floor(j / 3) * 0.26,
      0.322,
    )
  for (let j = 0; j < 3; j++) {
    b.post(ivory, x + 1 + j * 0.37, 1.404, z + 2.11, 0.152, 0.419)
    b.post(color, x + 1 + j * 0.37, 1.376, z + 2.11, 0.154, 0.204)
    b.post(0xffffff, x + 1 + j * 0.37, 1.624, z + 2.11, 0.165, 0.058)
    b.post(0x6cbdab, x + 1 + j * 0.37, 1.731, z + 2.11, 0.021, 0.216)
  }
  b.box(0xffffff, x, 2.67, z + 2.12, 5.18, 0.051, 0.132, 0, lampMat, false)
  for (let i = -2; i <= 2; i++) {
    b.post(iron, x + i * 1.02, 2.719, z + 2.71, 0.047, 0.43)
    b.ball(0xfff5db, x + i * 1.02, 2.414, z + 2.71, 0.139, 0.174, 0.139, lampMat)
    glow(b, x + i * 1.02, 2.411, z + 2.71, 1.29)
  }
  wash(b, x, z + 2.96, 9)
  b.ao(x, z + 0.42, 9.31, 7.61)
  s.block(x, z + 0.37, 6.15, 3.89, 3.7, '街角小店')
}
function parasol(b: Batch, s: Space, x: number, z: number, k: number) {
  b.post(0xac7647, x, 1.385, z, 0.051, 2.73)
  b.shape('cone', k, x, 2.821, z, 3.84, 0.88, 3.84)
  b.post(0xd7995a, x, 3.283, z, 0.074, 0.178)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    b.bar(ivory, [x, 3.262, z], [x + 1.91 * Math.sin(a), 2.39, z + 1.91 * Math.cos(a)], 0.041)
  }
  b.shape('disc', ivory, x, 0.81, z, 1.57, 0.094, 1.57)
  b.ao(x, z, 3.48)
  s.circle(x, z, 0.82, 2.84, '遮阳伞')
  for (const dir of [-1, 1]) {
    b.post(iron, x + 1.13 * dir, 0.26, z, 0.095, 0.466)
    b.post(k, x + 1.13 * dir, 0.525, z, 0.308, 0.12)
  }
}
function shops(scene: T.Group, b: Batch, s: Space) {
  booth(scene, b, s, -197, 116, 0, '小满柑橘铺', 'SUNNY   ·   TEA')
  booth(scene, b, s, -208, 116, 1, '小岛花房', 'GREEN   DAYS')
  for (const [x, z, c] of [
    [-189, 123, 0xff8844],
    [-205, 124, 0x46b68c],
    [-199, 127, 0xf4b832],
    [-212, 124, 0xef7956],
  ])
    parasol(b, s, x, z, c)
  sign(
    scene,
    '星河 WORLD · COCO Park',
    [-206.9, 12.7, 70.3],
    34,
    4.7,
    '#1e4854',
    '#fff1c9',
    1.022,
    'BANTIAN      /      SHENZHEN',
    '#d79460',
  )
  for (const [x, z, c, n, en] of [
    [-101, 57, 1, '山谷面包店', 'VALLEY   BREAD'],
    [-113, 57, 3, '风的书店', 'THE   BOOK   SHOP'],
    [-125, 57, 4, '榕树冰室', 'ICE   CLUB'],
    [78, 72, 2, '桃子商店', 'MOMO   STORE'],
    [95, 72, 1, '青橘咖啡', 'CITRUS   COFFEE'],
  ] as const)
    booth(scene, b, s, x, z, c, n, en)
  for (const [x, z, c] of [
    [-104, 68, 0x4db48b],
    [-117, 72, 0xffb434],
    [83, 83, 0xff8e77],
    [94, 84, 0x39bead],
  ])
    parasol(b, s, x, z, c)
}
export class Kitten {
  root = new T.Group()
  head = group(this.root, 0, 0.57, 0.167)
  tail = group(this.root, 0, 0.402, -0.303)
  paws: T.Group[] = []
  current: Point = [2.23, 149.8]
  follow = false
  trail: Point[] = []
  constructor(scene: T.Group) {
    scene.add(this.root)
    const m = this.root,
      h = this.head
    shadow(m, 0, 0.011, 0, 1.19, 1.16)
    part(m, 'ball', 0xee8a32, [0, 0.32, -0.038], [0.464, 0.48, 0.735])
    part(m, 'ball', ivory, [0, 0.266, 0.086], [0.41, 0.375, 0.56])
    part(h, 'ball', 0xff9d3e, [0, 0, 0], [0.64, 0.53, 0.55])
    part(h, 'ball', ivory, [0, -0.083, 0.119], [0.56, 0.35, 0.373])
    for (const i of [-1, 1]) {
      part(h, 'cone', 0xf89232, [i * 0.185, 0.21, -0.03], [0.242, 0.266, 0.183], [0, 0, -i * 0.28])
      part(h, 'cone', 0xffb695, [i * 0.185, 0.21, 0.014], [0.166, 0.18, 0.136], [0, 0, -i * 0.28])
      part(h, 'ball', 0x463124, [i * 0.112, -0.012, 0.256], [0.052, 0.078, 0.042])
      part(h, 'ball', 0xffffff, [i * 0.11, 0.001, 0.274], [0.015, 0.016, 0.014])
      part(h, 'ball', 0xf68a74, [i * 0.169, -0.08, 0.245], [0.079, 0.039, 0.023])
      part(h, 'ball', 0x0869a4, [i * 0.073, -0.224, 0.172], [0.167, 0.126, 0.125], [0, 0, i * 0.26])
      for (const j of [-1, 1]) {
        const paw = group(m, i * 0.131, 0.224, j * 0.203)
        this.paws.push(paw)
        part(paw, 'ball', 0xed872f, [0, -0.074, 0], [0.148, 0.255, 0.153])
        part(paw, 'ball', ivory, [0, -0.162, 0.029], [0.15, 0.124, 0.194])
      }
    }
    for (const j of [-1, 0, 1])
      part(h, 'ball', 0xcf572a, [j * 0.061, 0.18, 0.183], [0.043, 0.13, 0.038], [0.52, 0, 0])
    part(h, 'ball', 0xe96b63, [0, -0.065, 0.303], [0.06, 0.04, 0.029])
    ribbon(
      h,
      [
        [-0.043, -0.095, 0.298],
        [0, -0.113, 0.301],
        [0.043, -0.095, 0.298],
      ],
      0.008,
      0x3b2820,
    )
    part(h, 'ball', yellow, [0, -0.22, 0.215], [0.071, 0.069, 0.051])
    ribbon(
      this.tail,
      [
        [0, 0, 0],
        [0.016, 0.092, -0.14],
        [0, 0.36, -0.21],
        [0.06, 0.471, -0.194],
      ],
      0.058,
      0xf8912a,
    )
    part(this.tail, 'ball', ivory, [0.055, 0.464, -0.195], [0.127, 0.165, 0.127])
    this.root.scale.setScalar(1.18)
    this.root.position.set(2.23, 0.09, 149.8)
  }
  update(t: number, dt: number, player: Point, space: Space) {
    const a = this.current
    let speed = 0
    if (this.follow) {
      if (!this.trail.length || dist(player, this.trail.at(-1)!) > 0.62) this.trail.push([...player])
      if (this.trail.length > 24 || dist(a, player) > 22) {
        this.current = space.safe([player[0] + 1.21, player[1]], 0.21)
        this.trail = []
      } else if (this.trail.length > 2) {
        const target = this.trail[0],
          d = dist(a, target)
        if (d < 0.24) this.trail.shift()
        else {
          speed = Math.min(16, 4 + dist(a, player) * 1.9)
          const f = Math.min(1, (dt * speed) / d)
          this.current = space.move(a, (target[0] - a[0]) * f, (target[1] - a[1]) * f, 0.22)
        }
      }
    }
    const target = speed ? this.trail[0] : player
    if (target && dist(a, target) > 0.31) {
      const yaw = Math.atan2(target[0] - a[0], target[1] - a[1])
      this.root.rotation.y += angleDiff(this.root.rotation.y, yaw) * (1 - Math.exp(-dt * 9))
    }
    this.root.position.set(this.current[0], 0.086, this.current[1])
    this.head.rotation.z = Math.sin(t * 1.85) * 0.124
    this.head.rotation.x = -0.14 + Math.cos(t * 2.31) * 0.11
    this.tail.rotation.z = Math.sin(t * 4.2) * 0.47
    for (let i = 0; i < 4; i++)
      this.paws[i].rotation.x = speed ? Math.sin(t * 17) * (i === 0 || i === 3 ? 0.53 : -0.53) : 0
  }
}
function duck(scene: T.Group, size: number, white = false) {
  const root = group(scene)
  root.scale.setScalar(size)
  const c = white ? 0xfff9e6 : yellow
  part(root, 'ball', c, [0, 0.213, 0], [0.76, 0.49, 1.2])
  part(root, 'ball', c, [0, 0.59, 0.339], [0.614, 0.589, 0.591])
  part(root, 'ball', orange, [0, 0.543, 0.637], [0.343, 0.139, 0.333])
  for (const i of [-1, 1]) {
    part(root, 'ball', 0x221e24, [i * 0.193, 0.652, 0.557], [0.061, 0.088, 0.051])
    part(
      root,
      'ball',
      white ? 0xd6e4df : 0xf69a2f,
      [i * 0.312, 0.234, 0],
      [0.218, 0.316, 0.72],
      [0.192, 0, 0],
    )
  }
  for (let i = 1; i <= 2; i++)
    part(
      root,
      new T.TorusGeometry(i * 0.423 + 0.236, 0.014, 4, 32),
      paint(0xc1f5ff, -1),
      [0, 0.037, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0],
      false,
    )
  return root
}
function burjWalk(b: Batch, s: Space, garden: Garden) {
  const rail = promenade.map(([x, z]): Point => [x, z - 0.48])
  for (let i = 1; i < rail.length; i++) {
    const a = rail[i - 1],
      d = rail[i]
    const l = dist(a, d)
    b.line(0xe7ccaa, a, d, 0.13, 0.62, 0.27)
    b.line(0x63493c, a, d, 0.32, 0.146, 0.23, staticMat)
    b.line(0xb89b70, a, d, 0.47, 0.123, 0.067, staticMat)
    const turn = -Math.atan2(d[1] - a[1], d[0] - a[0])
    s.block((a[0] + d[0]) / 2, (a[1] + d[1]) / 2, l + 0.035, 0.61, 0.52, '湖岸', turn)
    const n = Math.round(l / 2.4)
    for (let j = 0; j < n; j++) {
      const x = mix(a[0], d[0], j / n),
        z = mix(a[1], d[1], j / n)
      b.box(0x66402a, x, 0.307, z, 0.195, 0.49, 0.19, turn)
      b.box(0xdab776, x, 0.574, z, 0.224, 0.064, 0.215, turn)
      if (j % 2 === 0) {
        b.box(0xffddb1, x, 0.263, z - 0.101, 0.187, 0.155, 0.069, turn, lampMat, false)
        glow(b, x, 0.27, z - 0.165, 1.01, 0xffbc67, 0.55)
        wash(b, x, z - 0.83, 3.7, 0xffca81, 0.27)
      }
    }
  }
  for (let x = -92; x < 55; x += 11.2) {
    const z = waterfront(x) - 8.6
    if (!s.hit(x, z, 1.71)) garden.palm(x, z, 8.9)
    if (!s.hit(x, z - 5, 3.62)) garden.bed(x, z - 5, 5.76, 1.39, true)
    if (!s.hit(x + 4, z - 1.2, 1.55))
      bench(b, s, x + 4, z - 1.2, Math.atan2(waterfront(x) - waterfront(x + 2), 2))
    if (!s.hit(x, z + 2.4, 0.52)) {
      lamp(b, x, z + 2.4, 4.05)
      s.circle(x, z + 2.4, 0.18, 4.51, '路灯')
    }
  }
  for (let j = 0; j < 6; j++) {
    const x = -137 + j * 10.1,
      z = 124 - (x + 139) * 0.239
    for (const side of [-1, 1]) {
      const v = z + side * 4.95
      if (s.hit(x, v, 1.91)) continue
      garden.palm(x, v, 8.13)
      if (!s.hit(x + 4.7, v - 1.04, 3.05)) garden.bed(x + 4.7, v - 1.04, 4.8, 1.51, j % 2 === 0)
    }
  }
}
export class Street {
  fountain?: Plaza
  cat?: Kitten
  ducks: T.Group[] = []
  flock = 0
  flockT = -100
  tokens: T.Group[] = []
  course?: T.Group
  line: Point[] = []
  constructor(
    public scene: T.Group,
    b: Batch,
    public space: Space,
    map: District,
    public city: City,
    garden: Garden,
  ) {
    const s = space
    if (city === 'bantian') {
      shops(scene, b, s)
      this.fountain = new Plaza(group(scene), b, s)
      this.cat = new Kitten(scene)
      for (const node of map.nodes) {
        if (node.t.railway !== 'subway_entrance' || node.pts[0][1] < -80) continue
        metro(scene, b, s, ...node.pts[0], node.t.ref || 'B')
      }
      wayfinding(scene, b, 6.15, 145.6, ['星空广场   ↑', '艺术中心   ←', '雅宝水库   →'])
      wayfinding(scene, b, -20.5, 87.8, ['双子塔   ↑', '雅宝站   ←', '剧场   ←'])
      wayfinding(scene, b, 7.8, 38.2, ['东座   →', '←   西座', '观景台   →'])
      wayfinding(scene, b, -123.8, 107.6, ['艺术中心   →', '←  COCO Park'], 1.32)
      wayfinding(scene, b, 110, 214, ['雅宝水库   →', '←   雅宝站'], Math.PI)
      wayfinding(scene, b, -37.1, 77.2, ['果茶铺  ←', '←  雅宝站', '东座   →'])
      bench(b, s, 9.6, 139, -Math.PI / 2)
      for (let i of [-1, 1]) {
        for (let z of [111, 172, 201]) bench(b, s, i * 10.1, z, (-i * Math.PI) / 2)
        for (let z = 14; z < 207; z += 21) if (Math.abs(z - 77) > 9) lamp(b, i * 14.2, z, 4.75)
        for (let j = 0; j < 4; j++) lamp(b, i * (29 + 18 * j), 88, 4.61)
        for (let j = 0; j < 7; j++) lamp(b, i * (23 + 16 * j), -59, 5.1)
        for (let j = -1; j < 9; j++) lamp(b, i * 8.21 - 149, j * 31 + 24, 7.6, -i)
        for (let j = 0; j < 5; j++) lamp(b, i * (19 + 26 * j), 214, 6.9, 0)
        for (const j of [38, 52, 66]) bench(b, s, j * i, 77)
      }
      for (const [x, z] of [
        [-114, 95],
        [-96, 94],
        [-63, 96],
        [-185, 108],
        [149, 311],
      ])
        bench(b, s, x, z, 0)
      // Flags and starting post for the short course.
      const course = (this.course = group(scene)),
        lane = new Batch(course)
      course.visible = false
      for (let i = 0; i < 4; i++) {
        const x = -7.8,
          z = 154 - i * 3.25
        lane.post(0x355056, x, 1.724, z, 0.048, 3.45)
        lane.shape(
          'cube',
          i % 2 ? 0x00897c : 0xfe8c37,
          x + 0.08,
          2.59,
          z,
          1.08,
          1.514,
          0.061,
          0,
          0.12,
          0.08,
        )
        lane.ball(yellow, x, 3.514, z, 0.16)
        glint(course, x + 0.14, 2.64, z + 0.067, 0.6, ivory)
      }
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++)
          lane.box(
            (i + j) % 2 ? 0xededda : iron,
            -6.585 + i * 0.467,
            0.065,
            153.2 + j * 0.47,
            0.462,
            0.013,
            0.461,
            0,
            staticMat,
            false,
          )
      lane.flush()
      for (const [x, z, k] of [
        [19, 95, 0],
        [-32, 101, 1],
        [-163, 69, 2],
        [99, 65, 1],
        [121, 205, 0],
      ]) {
        b.soft(0x192f44, x, 1.571, z, 2.216, 3.139, 0.51)
        b.box(0xe7c7a4, x, 3.179, z, 2.51, 0.184, 0.618)
        const txt = ['星空广场', '风的回声', '雅宝  10'][k]
        sign(
          scene,
          txt,
          [x, 1.733, z + 0.267],
          1.981,
          2.32,
          ['#ef7032', '#116f88', '#126553'][k],
          '#fff5cf',
          0,
          ['STAR PLAZA', 'ART  HALL', 'METRO'][k],
        )
        s.block(x, z, 2.39, 0.61, 3.2, '路牌')
      }
      for (const [x, z] of [
        [-161, 304],
        [110, -67],
        [-137, -64],
        [-141, 209],
        [165, 210],
        [-274, -71],
      ]) {
        b.post(iron, x, 2.44, z, 0.096, 4.9)
        b.soft(0x303e4b, x, 4.3, z, 0.571, 1.58, 0.434)
        for (let k = 0; k < 3; k++)
          b.ball(
            [0xe95649, 0xdb9d4e, 0x40db97][k],
            x,
            4.776 - k * 0.454,
            z + 0.22,
            0.301,
            0.301,
            0.14,
            k === 2 ? ink : staticMat,
          )
      }
      for (let i = 0; i < 6; i++) {
        const x = 4.84 + i * 0.78
        b.post(0x4c635e, x, 0.47, 203, 0.089, 0.94)
        b.post(0xf9cf59, x, 0.792, 203, 0.093, 0.141)
      }
      s.block(170, 285.2, 0.3, 3.74, 2.28, '水库铭牌')
      bench(b, s, 169.42, 299.1, 1.84)
      bench(b, s, 161.32, 316.4, 1.96)
      bench(b, s, 149.72, 334.51, 2.27)
      lamp(b, 168.9, 288.9, 3.97)
      lamp(b, 164.7, 311.1, 3.97)
      lamp(b, 156.2, 326.7, 3.97)
      lamp(b, 142.08, 341, 3.97)
      for (const [x, z] of stars) {
        const p = s.safe([x, z], 0.68)
        this.line.push(p)
        const token = group(scene, p[0], 1.1, p[1])
        glint(token, 0, 0, 0, 0.69, 0xffbc1f)
        part(token, new T.TorusGeometry(0.48, 0.023, 6, 32), paint(0xffdf6a, -1), [0, 0, 0])
        this.tokens.push(token)
      }
    } else if (city === 'dubai') {
      burjWalk(b, s, garden)
      for (const [x, z] of [
        [-42, 96],
        [-61, 102],
        [-86, 86],
        [-114, 106],
        [-145, 118],
        [-110, 63],
        [9, 115],
      ])
        garden.palm(x, z, 7.6)
      wayfinding(scene, b, -100, 91, ['Burj Khalifa  ↑', 'Lake   →', '←   Palm Walk'], -0.63)
      for (const [x, z] of [
        [-39, 87],
        [-117, 108],
        [-144, 124],
        [-3, 116],
      ])
        lamp(b, x, z)
      for (const [x, z] of [
        [-32, 99],
        [-118, 108],
        [-143, 122],
      ])
        bench(b, s, x, z)
    }
    if (city === 'custom') {
      for (const [x, z, a] of garden.seats) if (!s.hit(x, z, 1.41)) bench(b, s, x, z, a)
      for (const [x, z] of garden.lights)
        if (!s.hit(x, z, 0.29)) {
          lamp(b, x, z, 5.2)
          s.circle(x, z, 0.119, 5.56, '街灯')
        }
    }
    if (city !== 'custom')
      for (let i = 0; i < 5; i++) this.ducks.push(duck(scene, i ? 0.987 : 1.53, i === 0))
  }
  boards(b: Batch, stops: Spot[]) {
    for (const [i, o] of stops.entries()) {
      const [x, z] = o.photo!.marker,
        t = -(o.angle || 0)
      const xz = (u: number, v: number): Point => [
        x + u * Math.cos(t) + v * Math.sin(t),
        z + v * Math.cos(t) - u * Math.sin(t),
      ]
      for (const side of [-1, 1]) {
        const [a, d] = xz(0.69 * side, 0)
        b.post(iron, a, 1.1, d, 0.058, 2.14)
        b.post(0x997246, a, 0.12, d, 0.099, 0.24)
      }
      b.box(0x0b3845, x, 1.72, z, 1.83, 0.83, 0.119, t)
      b.box(0xffbc55, x, 2.142, z, 1.853, 0.05, 0.137, t)
      for (const side of [-1, 1]) {
        const [a, d] = xz(0, 0.065 * side)
        sign(
          this.scene,
          o.name,
          [a, 1.72, d],
          1.786,
          0.78,
          '#086564',
          '#fff8df',
          t + (side === 1 ? 0 : Math.PI),
          'PHOTO   /   0' + (i + 1),
          '#ebb04c',
        )
      }
      b.ao(x, z, 3.78, 1.84, 0.068, t)
      glow(b, x, 2.18, z, 1.38, 0xffcc84, 0.5)
      wash(b, x, z, 6.7, 0xffce83, 0.3)
    }
  }
  update(t: number, dt: number, player: Point, env: Weather, audio: AudioBus, eye: T.Vector3) {
    this.cat?.update(t, dt, player, this.space)
    this.fountain?.update(t, dt, env, Math.hypot(eye.x, eye.y, eye.z - 74), audio)
    lampMat.color.set(0xfff1d7).lerp(new T.Color(0xffcd61), env.level)
    for (const [i, o] of this.tokens.entries()) {
      o.rotation.y = t * 1.7 + i * 0.36
      o.rotation.z = 0.22 * Math.sin(t * 2.3 + i)
      o.position.y = 1.12 + 0.168 * Math.sin(t * 2.2 + i * 0.6)
    }
    this.flock = mix(this.flock, t - this.flockT < 18 ? 1 : 0, 1 - Math.exp(-dt * 1.04))
    for (let j = 0; j < this.ducks.length; j++) {
      const m = this.ducks[j],
        a = t * 0.336 - j * 0.425
      const [px, pz] =
        this.city === 'dubai'
          ? lakeBird(j, a, this.flock)
          : [
              mix(193 + Math.sin(a) * 3.5, 184.8 - Math.sin(j * 1.32) * 1.34 - j * 0.43, this.flock) +
                Math.sin(a * 3) * 0.7,
              mix(317 + j * 2.2, 307.26 + j * 2.12, this.flock) + Math.cos(a) * (1.6 - this.flock * 1.03),
            ]
      m.position.set(px, 0.045 + 0.036 * Math.sin(a * 8), pz)
      const look =
        this.city === 'bantian'
          ? Math.atan2(173.62 - px, 308.44 - pz)
          : Math.atan2(lakeView[0] - px, lakeView[1] - pz)
      m.rotation.y = mix(-1.7, look, this.flock) + Math.sin(a * 0.68) * (0.56 - 0.34 * this.flock)
      m.rotation.z = 0.09 * Math.sin(a * 4)
    }
  }
}
