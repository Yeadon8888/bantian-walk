import { Space } from './space'
import type { Point } from './geo'
import type { Zone } from './places'
export type RoomName = Exclude<Zone, 'outside'>
export const roomInfo: Record<
  RoomName,
  {
    w: number
    d: number
    h: number
    x: number
    y: number
    z: number
    angle: number
    start: Point
    exit: string
  }
> = {
  lobby: { w: 31, d: 21, h: 13.7, x: -59.12, y: 0, z: 1.1, angle: 0, start: [0, 4.77], exit: 'work' },
  studio: {
    w: 24,
    d: 19,
    h: 4.38,
    x: -59.12,
    y: 164.2,
    z: 42.04,
    angle: Math.PI,
    start: [0, 4.64],
    exit: 'work',
  },
  concert: { w: 26, d: 21, h: 10.8, x: -82, y: 0, z: 149, angle: 0, start: [0, 4.22], exit: 'music' },
  deck: {
    w: 27,
    d: 25,
    h: 0,
    x: 59.06,
    y: 369.1,
    z: -0.98,
    angle: Math.PI,
    start: [11.78, -5.48],
    exit: 'deck',
  },
}
export function layout(name: RoomName) {
  const { w, d } = roomInfo[name],
    s = new Space([-0.5 * w + 0.18, -0.5 * d + 0.18, 0.5 * w - 0.18, 0.5 * d - 0.18])
  const box = (x: number, z: number, w: number, d: number, l: string) => s.block(x, z, w, d, 13, l)
  if (name === 'lobby') {
    for (const i of [-1, 1]) {
      box(i * 7.16, -6.55, 10.27, 7.14, '大堂')
      box(i * 3.74, -0.92, 4.16, 1.53, '前台')
      for (const j of [-1, 1]) s.circle(13.52 * i, 6.81 * j, 0.697, 15, '立柱')
      box(i * 11.37, 3.06, 1.98, 4.47, '沙发')
      box(i * 9.23, 3.06, 1.52, 1.78, '茶几')
      for (const z of [-1.74, 6.5]) s.circle(i * 10.51, z, 0.58, 3, '盆景')
    }
    box(0, -9.26, 4.6, 2.12, '电梯')
    box(0, 10.17, 5.77, 1.48, '出口')
  } else if (name === 'studio') {
    for (const i of [-1, 1]) {
      box(i * 5, -4.48, 5.66, 1.72, '办公桌')
      for (const dx of [-1.59, 1.59]) box(i * 5 + dx, -2.89, 0.78, 0.92, '办公椅')
      for (const z of [-6.84, 6.41]) s.circle(i * 9.74, z, 0.71, 3, '盆景')
    }
    box(-10.88, 0.6, 1.34, 6.66, '书架')
    box(-6.17, 4.21, 5.1, 1.56, '沙发')
    box(-6.1, 2.02, 2.94, 1.19, '茶几')
    box(6.71, 1.664, 5.87, 3.27, '会议桌')
    box(0, 9.31, 5.41, 1.14, '电梯')
  } else if (name === 'concert') {
    box(0, -6.54, 5.77, 3.65, '琴台')
    for (const i of [-1, 1]) {
      for (const z of [0.67, 2.85, 5.03, 7.21]) box(6.92 * i, z, 8.61, 1.11, '座椅')
      box(11.84 * i, -1.14, 1.3, 18.42, '音响墙')
    }
    box(0, 9.85, 5.89, 1.62, '出口')
  } else {
    box(0, 11.33, 6.97, 3.74, '电梯')
    for (const i of [-1, 1]) {
      box(9.92 * i, 3.2, 1.99, 6.45, '休息椅')
      box(8.02 * i, 9.98, 5.17, 1.44, '花坛')
    }
    s.circle(0, -8.87, 0.53, 1.64, '观景镜')
  }
  return s
}
