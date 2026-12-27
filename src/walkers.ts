import { inDeck, deckLevel } from './shore'
import * as T from 'three'
import { Detail, Copies, detailMaterial } from './detail'
import { type Point, random } from './geo'
import type { Weather } from './sky'
import { shade, v } from './kit'
import { gait, stroll } from './gait'
import { Space, dist } from './space'

const skin = 0xf3bc91,
  hair = 0x322934,
  dye = -1
const shirts = [0xffe8b8, 0xf2f5eb, 0x60c7b8, 0xd4513f, 0xe9b948, 0x477c9d, 0x82abc7, 0xbc7892]
const denim = [0x334863, 0x313b4e, 0x31313d, 0x8f7364, 0x455a74]
const pavements = [
  // Boardwalk and plaza paths are always checked against built collision volumes.
  [-4.1, 89, -4.1, 177],
  [3.51, 91, 3.51, 142],
  [-1.94, 175, -1.94, 207],
  [12.81, 92, 12.81, 154],
  [-13.49, 107, -13.49, 198],
  [3.6, 177, 3.6, 207],
  [-35, 82, -8, 82],
  [7, 83, 54, 83],
  [-111, 102, -85, 102],
  [-74, 87, -19, 87],
  [22, 51, 72, 51],
  [-79, 55, -34, 55],
  [-21, 7, -21, 49],
  [2, 54, 2, 12],
  [-2, 3, -2, 52],
  [28, 79, 86, 79],
  [86, 87, 108, 87],
  [-179, 121, -165, 121],
  [-208, 121, -193, 121],
  [-142, 33, -142, 104],
  [-139, 126, -139, 199],
  [-159, 114, -159, 182],
  [-125, 179, -125, 121],
  [-127, 103, -127, 74],
  [42, 136, 19, 136],
  [56, 144, 91, 144],
  [104, 136, 104, 107],
  [64.96, 99, 64.96, 111],
  [60, 115, 49, 115],
  [70, 115, 82, 115],
  [-21, 185, -21, 159],
  [-104, 194, -31, 194],
  [39, 209, 94, 209],
  [126, 175, 126, 119],
  [176.6, 280, 172.5, 302],
  [168.1, 319, 154.6, 337],
  [-62, 42, -82, 42],
  [-123, 66, -88, 66],
  [1.61, 65, 27, 65],
  [-124, 80, -88, 80],
  [-183, 112, -162, 112],
  [123, 50, 123, 106],
]
function traveler(variant: number) {
  const d = new Detail(),
    formal = variant === 0,
    ponytail = variant === 1,
    cap = variant === 2
  const hairDye = ponytail ? 0x512c22 : hair
  d.loft(
    dye,
    [
      [-0.034, 0.174, -0.119, 0.131, 0.069],
      [0.061, 0.179, -0.139, 0.142, 0.071],
      [0.18, 0.151, -0.125, 0.128, 0.07],
      [0.367, 0.187, -0.124, 0.153, 0.085],
      [0.465, 0.198, -0.106, 0.111, 0.081],
      [0.501, 0.111, -0.081, 0.097, 0.05],
    ],
    3,
  )
  d.add('post', skin, 0, 0.527, 0.013, 0.128, 0.157, 0.12)
  d.add('ball', skin, 0, 0.687, 0.023, 0.283, 0.348, 0.266)
  d.add('ball', hairDye, 0, 0.737, -0.018, 0.309, 0.324, 0.273)
  d.add('ball', hairDye, -0.051, 0.804, 0.079, 0.221, 0.113, 0.147, 0, 0.156, -0.226)
  d.add('ball', hairDye, 0.084, 0.794, 0.062, 0.16, 0.118, 0.142, 0, -0.1, -0.46)
  for (const side of [-1, 1]) {
    d.add('ball', skin, 0.138 * side, 0.674, 0.016, 0.047, 0.065, 0.052)
    d.add('ball', 0x2d2426, 0.052 * side, 0.681, 0.145, 0.023, 0.034, 0.021)
    d.add('ball', 0xff9c74, 0.078 * side, 0.64, 0.121, 0.047, 0.018, 0.022)
    d.add('ball', hairDye, 0.121 * side, 0.729, 0.042, 0.052, 0.138, 0.106, -0.14)
    if (ponytail) d.add('ball', 0xffcd5b, 0.141 * side, 0.641, 0.031, 0.026, 0.049, 0.031)
    if (formal) {
      d.add(
        'box',
        0xf9f7e6,
        0.067 * side,
        0.458,
        0.107,
        0.102,
        0.069,
        0.053,
        0,
        -0.18 * side,
        -0.47 * side,
      )
      d.bar(0x395568, [side * 0.098, 0.493, 0.091], [0.008, 0.275, 0.163], 0.016, 'box')
    } else {
      d.add('ball', 0x313f51, 0.13 * side, 0.36, -0.006, 0.063, 0.317, 0.299, 0.09)
      d.add('ball', dye, 0.13 * side, 0.366, -0.002, 0.063, 0.289, 0.258, 0.09)
    }
  }
  d.add('ball', 0x8f4f3b, 0, 0.612, 0.145, 0.066, 0.014, 0.013)
  d.add('ball', 0xe8ab83, 0, 0.647, 0.154, 0.031, 0.042, 0.034)
  if (ponytail) {
    d.add('ball', hairDye, 0, 0.763, -0.154, 0.178, 0.18, 0.171)
    d.add('ball', hairDye, 0, 0.648, -0.201, 0.129, 0.307, 0.145, 0.503)
    d.add('post', dye, 0, 0.72, -0.176, 0.152, 0.043, 0.158, 0.44)
  }
  if (cap) {
    d.add('cap', dye, 0, 0.784, 0.012, 0.352, 0.31, 0.34)
    d.add('ball', dye, 0, 0.786, 0.142, 0.34, 0.027, 0.237)
    d.add('box', 0xffedbe, 0, 0.842, 0.173, 0.079, 0.044, 0.031)
  }
  if (formal) {
    d.add('box', 0x294a64, 0, 0.242, 0.164, 0.084, 0.121, 0.021)
    d.add('box', 0xffffff, 0, 0.253, 0.176, 0.069, 0.076, 0.009)
    d.add('box', 0x1b9289, 0, 0.28, 0.185, 0.063, 0.023, 0.004)
  } else {
    d.add('rounded', cap ? 0xa45c34 : 0x23435c, 0, 0.256, -0.182, 0.302, 0.398, 0.191)
    d.add('rounded', cap ? 0xdfa24a : 0x376781, 0, 0.202, -0.262, 0.248, 0.176, 0.108)
    d.add('box', 0xfdf6df, 0, 0.324, -0.28, 0.061, 0.064, 0.028)
  }
  return d.get()
}
function limbs() {
  const arm = new Detail(),
    thigh = new Detail(),
    shin = new Detail(),
    foot = new Detail()
  arm.add('ball', dye, 0, -0.065, 0, 0.145, 0.194, 0.153)
  arm.add('taper', dye, 0, -0.146, 0.006, 0.135, 0.173, 0.14, 0, 0, Math.PI)
  arm.add('pipe', skin, 0, -0.263, 0.012, 0.107, 0.158, 0.108, -0.167)
  arm.add('ball', skin, 0, -0.334, 0.026, 0.12, 0.14, 0.121)
  arm.add('taper', skin, 0, -0.456, 0.059, 0.112, 0.24, 0.111, -0.293, 0, Math.PI)
  arm.add('ball', skin, 0, -0.61, 0.106, 0.092, 0.154, 0.106, -0.224)
  thigh.add('taper', dye, 0, -0.183, 0, 0.172, 0.47, 0.183, 0, 0, Math.PI)
  thigh.add('ball', dye, 0, -0.416, 0, 0.138, 0.16, 0.152)
  shin.add('taper', dye, 0, -0.186, 0, 0.149, 0.418, 0.157, 0, 0, Math.PI)
  shin.add('post', 0xeadfc9, 0, -0.402, 0, 0.111, 0.073, 0.121)
  foot.add('rounded', 0xede5d0, 0, -0.064, 0.036, 0.142, 0.047, 0.256)
  foot.add('rounded', dye, 0, -0.015, 0.035, 0.14, 0.096, 0.246)
  foot.add('box', 0xe7e4cb, 0, 0.034, 0.078, 0.096, 0.021, 0.084, 0.273)
  return [arm, thigh, shin, foot].map((d) => d.get())
}
type Walker = {
  a: Point
  b: Point
  style: number
  shirt: number
  trousers: number
  shoes: number
  shift: number
  pace: number
  scale: number
}

export class Walkers {
  people: Walker[] = []
  parts: Copies[] = []
  constructor(space: Space, scene: T.Group, sky: Weather) {
    const rand = random(5783)
    for (const [x, z, u, r] of pavements) {
      const a: Point = [x, z],
        b: Point = [u, r]
      if (!space.clear(a, b, 0.36)) continue
      const style = Math.floor(rand() * 3)
      const scale = 0.93 + 0.131 * rand()
      this.people.push({
        a,
        b,
        style,
        scale,
        shift: rand() * dist(a, b) * 1.8,
        pace: (0.94 + rand() * 0.36) * scale,
        shirt: shirts[Math.floor(rand() * shirts.length)],
        trousers: denim[Math.floor(rand() * denim.length)],
        shoes: rand() < 0.5 ? 0x132531 : 0xe0e7ea,
      })
    }
    const mat = detailMaterial(sky),
      n = this.people.length
    for (let i = 0; i < 3; i++) this.parts.push(new Copies(scene, traveler(i), mat, n, '行人'))
    for (const model of limbs()) this.parts.push(new Copies(scene, model, mat, 2 * n, '行走'))
    const sh = shade.clone()
    sh.opacity = 0.58
    this.parts.push(
      new Copies(scene, new T.PlaneGeometry(0.99, 1.21).rotateX(-Math.PI / 2), sh, n, '脚下投影', false),
    )
  }
  update(t: number, eye: T.Vector3) {
    for (const part of this.parts) part.reset()
    const base = new T.Matrix4(),
      part = new T.Matrix4(),
      s = v()
    const draw = (id: number, x: number, y: number, z: number, pitch: number, color: number) => {
      part.makeRotationX(pitch).setPosition(x, y, z)
      this.parts[id].add(part.premultiply(base), color)
    }
    for (const w of this.people) {
      const { x, z, yaw, steps, weight } = stroll(w.a, w.b, t + w.shift, w.pace)
      const dist2 = (eye.x - x) ** 2 + (eye.z - z) ** 2 + eye.y ** 2
      if (dist2 > 175 * 175 || dist2 < 3.11) continue
      base
        .makeRotationY(yaw)
        .scale(s.setScalar(w.scale))
        .setPosition(x, inDeck(x, z) ? deckLevel + 0.017 : 0.052, z)
      draw(7, 0, 0.045, 0, 0, 0xffffff)
      for (const side of [-1, 1]) {
        const { hip, thigh, kneeZ, kneeY, ankle, along, shin, shoe } = gait(steps / w.scale, side, weight)
        if (side < 0) draw(w.style, 0, hip, 0, 0.023 + 0.022 * weight, w.shirt)
        const a = 0.095 * side
        draw(3, 0.201 * side, hip + 0.431, 0.008, along * 0.975 - 0.033, w.shirt)
        draw(4, a, hip, 0, thigh, w.trousers)
        draw(5, a, kneeY, kneeZ, shin, w.trousers)
        draw(6, a, ankle, along, shoe, w.shoes)
      }
    }
    for (const part of this.parts) part.update()
  }
}
