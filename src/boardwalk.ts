import * as T from 'three'
import { random } from './geo'
import { Batch, sign, tau, staticMat, shine, ink, bloom } from './kit'
import { dist, interpolate } from './space'
import { deckLevel as y, rails, landside, shore, bank } from './shore'
import { glow, wash } from './lighting'

const bronze = 0x414850,
  steel = 0xa8bdc0,
  oak = 0xa36136
function buoy(b: Batch, x: number, z: number, turn: number) {
  const u = Math.cos(turn),
    v = Math.sin(turn)
  const point = (a: number, r: number): [number, number, number] => [
    x + u * a + 0.155 * v,
    y + 0.65 + r,
    z - v * a + 0.155 * u,
  ]
  for (let k = 0; k < 32; k++) {
    const a = (tau * k) / 32,
      h = (tau * (k + 1.14)) / 32
    const color = (k + 2) % 8 < 4 ? 0xf64b20 : 0xfff2d9
    b.bar(
      color,
      point(Math.cos(a) * 0.35, Math.sin(a) * 0.35),
      point(Math.cos(h) * 0.35, Math.sin(h) * 0.35),
      0.159,
      'tube',
      staticMat,
    )
    b.bar(
      0xe3c5a6,
      point(Math.cos(a) * 0.47, Math.sin(a) * 0.47),
      point(Math.cos(h) * 0.47, Math.sin(h) * 0.47),
      0.018,
      'tube',
      staticMat,
      false,
    )
  }
  for (const a of [0.25, 0.75, 1.25, 1.75]) {
    const c = Math.cos(a * Math.PI),
      s = Math.sin(a * Math.PI)
    b.bar(0xffeee1, point(c * 0.337, s * 0.337), point(c * 0.47, s * 0.47), 0.04, 'tube')
  }
}
function marsh(b: Batch) {
  const r = random(160412)
  for (let i = 0; i < 88; i++) {
    const z = 278 + r() * 68,
      x = shore(z) + 0.04 + r() * 0.66
    const w = 0.43 + r() * 1.12
    b.shape(
      'pebble',
      [0x726d65, 0x998774, 0x878375, 0x51565b][i % 4],
      x,
      -0.016,
      z,
      w,
      0.15 + r() * 0.4,
      w * 1.22,
      r() * 0.33,
      r() * 3.5,
      0.2,
      bloom,
      false,
    )
  }
  for (let i = 0; i < 34; i++) {
    const z = 279 + r() * 66
    if (z > 299 && z < 316) continue
    const x = shore(z) + r() * 0.89
    for (let k = 0; k < 13; k++) {
      const a = x + r() * 0.37,
        c = z + r() * 0.64
      const h = 0.34 + 0.89 * r()
      b.shape(
        'leaf',
        r() < 0.5 ? 0x809b32 : 0x4c7336,
        a,
        h * 0.4,
        c,
        0.071,
        h,
        0.029,
        r() - 0.5,
        r() * 6,
        r() - 0.5,
        bloom,
        false,
      )
      if (k % 6) continue
      b.post(0x587638, a, h * 0.46, c, 0.011, h, bloom, false)
      b.post(0x97522d, a, h - 0.09, c, 0.027, 0.18, bloom, false)
    }
  }
  for (let i = 0; i < 18; i++) {
    const z = 279 + r() * 65
    if (z > 302 && z < 319) continue
    const x = shore(z) + r() * 2.5 + 2
    for (let j = 0; j < 10; j++) {
      const d = 0.19 + r() * 0.45
      b.shape(
        'tube',
        r() < 0.5 ? 0x448044 : 0x778d35,
        x + r() * 2,
        0.05 + r() * 0.028,
        z + r() * 2,
        d,
        0.014,
        d * 0.91,
        r() * 0.115,
        r() * 6,
        0.074,
        bloom,
        false,
      )
    }
    for (let j = 0; j < 8; j++) {
      const angle = (tau * j) / 8
      b.shape(
        'puff',
        j % 2 ? 0xffb5be : 0xffd7cc,
        x + 0.09 * Math.sin(angle),
        0.139,
        z + 0.09 * Math.cos(angle),
        0.087,
        0.18,
        0.075,
        0.74,
        angle,
        0,
        bloom,
        false,
      )
    }
    b.shape('puff', 0xf9c44a, x, 0.144, z, 0.103, 0.111, 0.103, 0, 0, 0, bloom, false)
  }
}
export function promenade(scene: T.Group, b: Batch) {
  let post = 0
  for (let j = 1; j < bank.length; j++) {
    const a = rails[j - 1],
      d = rails[j]
    const turn = -Math.atan2(d[1] - a[1], d[0] - a[0])
    const count = Math.max(2, Math.round(dist(a, d) / 2.52))
    b.line(0x634234, bank[j - 1], bank[j], -0.005, 0.098, 0.293, staticMat, true)
    b.line(0x76492e, landside[j - 1], landside[j], 0.071, 0.09, 0.154, staticMat, true)
    b.line(0x322e29, a, d, y + 0.068, 0.129, 0.119, staticMat, true)
    b.line(0x63371f, a, d, y + 0.964, 0.14, 0.063, staticMat, true)
    b.line(oak, a, d, y + 1.012, 0.184, 0.066, staticMat, true)
    b.line(0xe3a471, a, d, y + 1.048, 0.151, 0.009, staticMat, true)
    for (let level = 1; level <= 6; level++)
      b.line(steel, a, d, y + 0.12 + 0.122 * level, 0.016, 0.016, shine, false)
    for (let k = 0; k < count + (j === bank.length - 1 ? 1 : 0); k++, post++) {
      const [x, z] = interpolate(a, d, k / count)
      b.box(bronze, x, y + 0.51, z, 0.123, 1.027, 0.119, turn)
      b.box(0x384048, x, y + 0.065, z, 0.24, 0.124, 0.228, turn)
      b.box(0x29353b, x, y + 0.905, z, 0.185, 0.068, 0.146, turn)
      b.ao(x, z, 0.8, 0.74, y + 0.005)
      if (post % 3 === 1) {
        b.box(bronze, x, y + 1.067, z, 0.228, 0.055, 0.214, turn)
        b.box(0xffecb6, x, y + 1.16, z, 0.189, 0.136, 0.18, turn, ink, false)
        b.box(0x2d3838, x, y + 1.25, z, 0.236, 0.053, 0.22, turn)
        glow(b, x, y + 1.16, z, 1.59, 0xffb657, 0.74)
        wash(b, x - 0.45, z, 5.8, 0xffb94d, 0.3, y + 0.017)
      }
      if ((j === 3 && k === 2) || (j === 5 && k === 2)) buoy(b, x, z, turn)
    }
  }
  for (const i of [0, bank.length - 1])
    b.line(0x7a4829, bank[i], landside[i], 0.072, 0.104, 0.156, staticMat, true)
  // Engraved plaque facing the approach between the two lookouts.
  b.soft(bronze, 170, 1.1, 285.2, 0.29, 2.21, 3.71)
  b.box(0xc79c63, 169.84, 1.12, 285.2, 0.032, 1.29, 3.52)
  sign(
    scene,
    '雅 宝 水 库',
    [169.815, 1.12, 285.2],
    3.45,
    1.21,
    '#1f4847',
    '#fff1d4',
    -Math.PI * 0.5,
    'YABAO  RESERVOIR',
  )
  wash(b, 169.48, 285.2, 6.7, 0xffc07d, 0.28)
  marsh(b)
}
