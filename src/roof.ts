import * as T from 'three'
import { type Point, outline, random } from './geo'
import { Batch, staticMat, shine, bloom, tau } from './kit'
import { type Space } from './space'
import { type Bay, roofPlan } from './roof-plan'

const silver = 0xd5dbd8,
  cap = 0x87969e,
  trim = 0x59656c,
  voidColor = 0x26343a
const fanRim = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const fanGrill = new T.TorusGeometry(0.5, 0.013, 4, 26)

/** Planar glass, tilted PV racks, planted terraces, vent housings and access rooms.
 * Dimensions and details are scenery, not a record of actual building services.
 */
function equipment(b: Batch, space: Space, base: number, bay: Bay, rich: boolean, seed: number) {
  const { x, z, w, d, turn, part } = bay
  const c = Math.cos(turn),
    s = Math.sin(turn)
  const at = (a: number, q: number): Point => [x + c * a + s * q, z + c * q - s * a]
  const box = (
    col: number,
    a: number,
    h: number,
    q: number,
    W: number,
    H: number,
    D: number,
    pitch = 0,
    mat: T.Material = staticMat,
  ) => {
    const [X, Z] = at(a, q)
    b.shape('cube', col, X, base + h, Z, W, H, D, pitch, turn, 0, mat, false)
  }
  const high =
    part === 'plant' ? 2.45 + seed * 1.65 : part === 'garden' ? 2.12 : part === 'vent' ? 1.89 : 1.14
  if (rich) space.block(x, z, w, d, base + high + 0.15, '屋顶设施', turn, base - 0.08)
  box(0x596771, 0, 0.068, 0, w + 0.21, 0.12, d + 0.21)
  box(0x9eaaaa, 0, 0.175, 0, w, 0.13, d)
  if (!rich) {
    if (part === 'plant') {
      box(0xafbab5, 0, high * 0.5, 0, w * 0.76, high, d * 0.82)
      box(silver, 0, high + 0.038, 0, w * 0.81, 0.18, d * 0.87)
    } else if (part === 'garden') box(0x5b8656, 0, 0.38, 0, w * 0.9, 0.42, d * 0.87)
    else
      for (const a of [-1, 0, 1])
        box(part === 'glass' ? 0x668b9a : 0x405a72, a * w * 0.32, 0.38, 0, w * 0.29, 0.34, d * 0.91)
    return
  }
  b.ao(x, z, w * 1.81, d * 2.1, base + 0.048, turn)
  if (part === 'plant') {
    const wall = seed > 0.49 ? 0xbbc2be : 0x959fa1
    box(wall, 0, high / 2, 0, w * 0.9, high, d * 0.89)
    box(trim, 0, high - 0.225, 0, w * 0.958, 0.22, d * 0.94)
    box(silver, 0, high, 0, w, 0.221, d)
    for (const sign of [-1, 1]) {
      box(trim, w * 0.11, high * 0.51, sign * d * 0.452, w * 0.49, high * 0.53, 0.067)
      for (let j = -3; j <= 3; j++)
        box(
          cap,
          w * 0.11,
          high * (0.51 + j * 0.075),
          sign * (d * 0.452 + 0.052),
          w * 0.48,
          0.061,
          0.112,
          0.35,
        )
      box(0x687882, -w * 0.293, 1.27, sign * d * 0.452, 1.026, 2.1, 0.1)
      for (let k = -1; k <= 1; k++) box(cap, w * 0.458 * sign, high * 0.5, d * k * 0.31, 0.15, high, 0.19)
      box(cap, 0, high + 0.144, sign * d * 0.46, w, 0.109, 0.119)
    }
    for (let j = -1; j <= 1; j++) {
      box(cap, j * w * 0.222, high + 0.157, 0, w * 0.172, 0.14, d * 0.46)
      box(0x4e6168, j * w * 0.222, high + 0.235, 0, w * 0.148, 0.064, d * 0.42)
    }
  } else if (part === 'solar' || part === 'glass') {
    const solar = part === 'solar'
    const n = solar ? 3 : 2,
      dep = (d * 0.871) / n,
      pitch = solar ? 0.191 : 0.128
    for (let j = 0; j < n; j++) {
      const offset = (j - (n - 1) * 0.5) * (dep + 0.072)
      const a = solar ? pitch : j === 0 ? -pitch : pitch
      const H = 0.532 + 0.5 * dep * Math.sin(pitch)
      box(0xa7b6b7, 0, H, offset, w * 0.94, 0.114, dep, a)
      box(solar ? 0x243d61 : 0x558da7, 0, H + 0.076, offset, w * 0.909, 0.06, dep * 0.91, a, shine)
      for (let i = -3; i <= 3; i++)
        box(silver, i * w * 0.117, H + 0.115, offset, 0.049, 0.035, dep * 0.94, a)
      box(0xc6d4d5, 0, H + 0.129, offset, w * 0.91, 0.03, 0.048)
      for (const i of [-1, 1]) box(trim, i * w * 0.38, 0.39, offset, 0.116, 0.52, dep * 0.46)
    }
  } else if (part === 'vent') {
    const fans = w > 8 ? 3 : 2
    const size = Math.min((w * 0.826) / fans, d * 0.784, 3.18)
    for (let i = 0; i < fans; i++) {
      const u = ((i - (fans - 1) / 2) * w * 0.94) / fans
      const [X, Z] = at(u, 0)
      box(trim, u, 0.783, 0, size * 1.054, 1.121, size * 1.029)
      box(silver, u, 1.363, 0, size * 1.118, 0.182, size * 1.077)
      for (const a of [-1, 1]) {
        for (let j = 1; j <= 4; j++)
          box(cap, u, 0.27 + j * 0.207, a * size * 0.515, size, 0.074, 0.14, 0.33)
        box(silver, u + a * size * 0.51, 0.753, 0, 0.115, 1.047, size * 1.06)
      }
      b.shape(fanRim, cap, X, base + 1.56, Z, size, 0.31, size, 0, 0, 0, staticMat, false)
      b.shape(fanRim, voidColor, X, base + 1.712, Z, size * 0.9, 0.039, size * 0.9, 0, 0, 0, bloom, false)
      for (let k = 0; k < 6; k++) {
        const theta = (k * tau) / 6 + seed
        b.shape(
          'cube',
          trim,
          X + Math.sin(theta) * size * 0.229,
          base + 1.747,
          Z + Math.cos(theta) * size * 0.229,
          0.139 * size,
          0.049,
          0.371 * size,
          0.032,
          theta + 0.32,
          0,
          staticMat,
          false,
        )
      }
      b.shape(
        fanGrill,
        cap,
        X,
        base + 1.81,
        Z,
        size * 0.729,
        size * 0.729,
        size * 0.729,
        Math.PI / 2,
        0,
        0,
        bloom,
        false,
      )
      b.post(0x99a2a3, X, base + 1.79, Z, 0.154 * size, 0.131, staticMat, false)
    }
  } else {
    box(0x936e4c, 0, 0.307, 0, w * 0.948, 0.189, d * 0.93)
    for (const i of [-1, 1]) {
      box(0xddcdb8, 0, 0.526, i * d * 0.308, w * 0.91, 0.52, d * 0.255)
      box(0x597940, 0, 0.811, i * d * 0.308, w * 0.87, 0.07, d * 0.215)
      for (let k = -3; k <= 3; k++) {
        const [X, Z] = at(w * 0.128 * k, i * d * 0.309)
        const height = 0.71 + 0.27 * Math.sin(seed + k * 4 + i)
        b.shape(
          'pebble',
          [0x4d7533, 0x38684b, 0x80a045][(k + 3) % 3],
          X,
          base + 1.13,
          Z,
          w * 0.15,
          height,
          d * 0.253,
          0,
          turn,
          0,
          bloom,
          false,
        )
      }
    }
  }
}

export function roofDetails(
  b: Batch,
  space: Space,
  p: Point[],
  h: number,
  id: number,
  kind: number,
  rich: boolean,
) {
  const source = random(id * 23 + 7)
  const plan = roofPlan(p, id, kind, rich)
  if (rich && (kind > 3 || h <= 33)) {
    const poly = outline(p)
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        v = poly[(i + 1) % poly.length]
      b.line(0xb2babb, a, v, h + 0.36, 0.27, 0.69, staticMat, false)
      b.line(silver, a, v, h + 0.765, 0.38, 0.135, staticMat, false)
    }
  }
  for (const zone of plan) equipment(b, space, h, zone, rich, source())
}

export function towerPlant(b: Batch, space: Space, x: number, z: number, dir: number) {
  const turn = 0.5,
    c = Math.cos(turn),
    s = Math.sin(turn)
  const at = (a: number, q: number): Point => [x + c * a + s * q, z + c * q - s * a]
  const box = (col: number, a: number, h: number, q: number, w: number, d: number, l: number) => {
    const [X, Z] = at(a, q)
    b.box(col, X, 358.5 + h, Z, w, d, l, turn, staticMat, false)
  }
  const base = 358.5
  box(0x324249, 0, 0.153, 0, 31, 0.3, 26)
  box(0x99a4a1, 0, 0.372, 0, 30.4, 0.18, 25.4)
  for (const j of [-1, 1]) {
    for (const k of [-1, 1]) {
      const [X, Z] = at(8.54 * j, 7.91 * k)
      equipment(
        b,
        space,
        base + 0.46,
        { x: X, z: Z, w: 11.55, d: 6.52, turn, part: j === dir ? 'vent' : 'solar' },
        true,
        0.272,
      )
    }
    box(0x637278, 0, 0.96, j * 3.99, 28, 0.65, 1.15)
    for (let k = -6; k <= 6; k++) box(silver, k * 2.19, 0.972, j * 3.99, 0.154, 0.732, 1.22)
    for (const q of [12.91, 16.25, 19.51]) {
      box(trim, 0, 0.106, j * q, 22, 0.222, 0.172)
      for (let k = -5; k <= 5; k++) {
        const [X, Z] = at(k * 2.2, j * q)
        b.post(silver, X, base + 0.592, Z, 0.045, 1.134, staticMat, false)
      }
      box(0xe2e7e4, 0, 1.139, j * q, 22, 0.069, 0.093)
    }
  }
  equipment(b, space, base + 0.46, { x, z, w: 17.19, d: 6.09, turn, part: 'plant' }, true, 0.92)
  for (const sign of [-1, 1]) {
    for (const height of [1.05, 0.9]) box(silver, sign * 15.71, height, 0, 0.055, 0.055, 23)
    for (let j = -5; j <= 5; j++) {
      const [X, Z] = at(15.71 * sign, j * 2.3)
      b.post(silver, X, base + 0.514, Z, 0.043, 1.04, staticMat, false)
    }
  }
}
