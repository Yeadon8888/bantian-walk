import * as T from 'three'
import { group, part, paint, ribbon, shadow, v } from './kit'
import { mix, clamp } from './space'
export const suits = [
  {
    name: '小橘子',
    base: 0xff8726,
    pale: 0xffc244,
    deep: 0xe65a13,
    trim: 0x49a66f,
    bag: 0x2d9985,
    shoe: 0xeb613b,
  },
  {
    name: '薄荷蛙',
    base: 0x47cda2,
    pale: 0x9fdf79,
    deep: 0x138f85,
    trim: 0xf6b936,
    bag: 0xed9248,
    shoe: 0x217f7d,
  },
  {
    name: '莓莓兔',
    base: 0xf58199,
    pale: 0xffbccb,
    deep: 0xd95084,
    trim: 0x9853ac,
    bag: 0x9653a2,
    shoe: 0xcc4588,
  },
  {
    name: '蓝莓熊',
    base: 0x5895ee,
    pale: 0x8dcaff,
    deep: 0x3657ae,
    trim: 0xffaf49,
    bag: 0x355794,
    shoe: 0x3461a1,
  },
] as const
const cream = 0xfff2d2,
  face = 0xffce9c,
  hair = 0x542d29,
  black = 0x371e26
export const mascotScale = 0.73
// Recomputed smooth normals leave an isolated duplicate at each UV pole of a sphere.
function normalizePoles(geom: T.BufferGeometry) {
  geom.computeVertexNormals()
  const { normal, position } = geom.attributes
  for (let i = 0; i < normal.count; i++) {
    const point = v().fromBufferAttribute(normal, i)
    if (point.lengthSq() < 1e-8) normal.setXYZ(i, 0, position.getY(i) > 0 ? 1 : -1, 0)
  }
}
const unit = new T.SphereGeometry(0.5, 36, 24)
const soleGeom = new T.SphereGeometry(0.5, 24, 16)
for (let j = 0; j < soleGeom.attributes.position.count; j++) {
  const pos = soleGeom.attributes.position
  const squash = (k: number) => Math.sign(k) * Math.abs(k * 2) ** 0.68 * 0.5
  pos.setXYZ(j, squash(pos.getX(j)), squash(pos.getY(j)), squash(pos.getZ(j)))
}
normalizePoles(soleGeom)
const bodyGeo = new T.SphereGeometry(0.5, 16, 12)
function faceSurface() {
  const geom = new T.SphereGeometry(0.5, 62, 38)
  const xyz = geom.attributes.position
  const colors = []
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i) * 2,
      y = xyz.getY(i) * 2,
      z = xyz.getZ(i) * 2
    const blush = Math.exp(-(((Math.abs(x) - 0.606) / 0.254) ** 2 + ((y + 0.247) / 0.206) ** 2))
    const shade = clamp((Math.hypot(x, y) - 0.77) * 2.8, 0, 0.38)
    const c = new T.Color(0xffd2a1)
      .lerp(new T.Color(0xff786b), blush * 0.98)
      .lerp(new T.Color(0xcc7447), shade * 0.41)
    colors.push(c.r, c.g, c.b)
    xyz.setX(i, x * 0.5 * (1 + 0.036 * (1 - y * y) - y * 0.033))
    xyz.setZ(i, z * 0.5 * (1 - 0.043 * y))
  }
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  normalizePoles(geom)
  return geom
}
const skinGeo = faceSurface()
const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 })
function oval(
  parent: T.Object3D,
  col: number | T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  turn = 0,
) {
  return part(parent, Math.max(w, h, d) > 0.6 ? unit : bodyGeo, col, [x, y, z], [w, h, d], [0, 0, turn])
}
function starMesh() {
  const s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.25 : 0.48
    if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a))
    else s.lineTo(r * Math.cos(a), r * Math.sin(a))
  }
  s.closePath()
  const geom = new T.ExtrudeGeometry(s, {
    depth: 0.075,
    bevelThickness: 0.056,
    bevelSize: 0.045,
    bevelSegments: 3,
  })
  geom.center()
  return geom
}
export const star = starMesh()
export function glint(parent: T.Object3D, x: number, y: number, z: number, size: number, c = 0xffce42) {
  return part(parent, star, paint(c, 0.7), [x, y, z], [size, size, size])
}
const duo = [-1, 1]
export type Pose = 'normal' | 'wave' | 'cheer' | 'ride' | 'sit' | 'float' | 'dance' | 'fly'
export class Doll {
  root = new T.Group()
  rig = group(this.root)
  torso = group(this.rig, 0, 0.585, 0)
  head = group(this.torso, 0, 0.547, 0.042)
  eyes: T.Group[] = []
  feet: T.Group[] = []
  arms: T.Group[] = []
  ears: T.Group[] = []
  sprout = group(this.head, 0, 0.503, -0.042)
  bag = group(this.torso, 0, 0.04, -0.256)
  shade: T.Mesh
  scooter = group(this.root)
  wheels: T.Group[] = []
  phase = 0
  running = 0
  blink = 1
  constructor(
    public parent: T.Object3D,
    public suit = 0,
  ) {
    const c = suits[suit] || suits[0]
    parent.add(this.root)
    this.root.name = 'Tuan Tuan'
    this.root.scale.setScalar(mascotScale)
    this.rig.name = 'Body root'
    this.head.name = 'Head'
    this.sprout.name = 'Sprout'
    this.bag.name = 'Daypack'
    this.torso.name = 'Spine'
    this.shade = shadow(this.root, 0, 0.022, 0.03, 1.45, 0.95)
    this.shade.name = 'contact shadow'
    // Tapered, rounded romper with inset shirt and a scalloped collar.
    oval(this.torso, c.base, 0, -0.006, 0, 0.69, 0.683, 0.555)
    oval(this.torso, cream, 0, 0.027, 0.142, 0.556, 0.62, 0.307)
    oval(this.torso, c.pale, 0, -0.115, 0.131, 0.619, 0.384, 0.338)
    oval(this.torso, c.deep, 0, -0.095, 0.28, 0.296, 0.215, 0.088)
    glint(this.torso, 0, -0.077, 0.33, 0.136, 0xfff0ad)
    for (const dir of duo) {
      oval(this.torso, c.pale, 0.166 * dir, 0.066, 0.237, 0.089, 0.413, 0.073, 0.109 * dir)
      oval(this.torso, cream, 0.165 * dir, 0.036, 0.28, 0.058, 0.059, 0.038)
      const foot = group(this.rig, 0.168 * dir, 0.354, 0.011)
      this.feet.push(foot)
      foot.name = dir < 0 ? 'Leg.R' : 'Leg.L'
      oval(foot, c.base, 0, -0.079, 0, 0.269, 0.326, 0.249)
      oval(foot, cream, 0, -0.14, 0, 0.228, 0.177, 0.227)
      oval(foot, c.shoe, 0, -0.215, 0.053, 0.289, 0.221, 0.383)
      part(foot, soleGeom, cream, [0, -0.283, 0.054], [0.296, 0.128, 0.392])
      oval(foot, cream, 0, -0.219, 0.184, 0.271, 0.138, 0.182)
      oval(foot, c.pale, 0, -0.155, 0.139, 0.19, 0.049, 0.061)
      const arm = group(this.torso, 0.306 * dir, 0.129, 0)
      this.arms.push(arm)
      arm.name = dir < 0 ? 'Arm.R' : 'Arm.L'
      oval(arm, c.base, 0, -0.116, 0, 0.247, 0.348, 0.253, 0.07 * dir)
      oval(arm, c.pale, 0, -0.215, 0.017, 0.234, 0.117, 0.238)
      oval(arm, face, 0, -0.288, 0.034, 0.189, 0.209, 0.182)
      oval(arm, face, -dir * 0.062, -0.258, 0.109, 0.094, 0.121, 0.081)
      oval(this.torso, cream, 0.127 * dir, 0.212, 0.192, 0.296, 0.151, 0.179, 0.17 * dir)
      ribbon(
        this.torso,
        [
          [dir * 0.213, 0.22, -0.121],
          [dir * 0.295, 0.175, 0.08],
          [dir * 0.244, -0.086, 0.16],
        ],
        0.031,
        c.bag,
      )
    }
    // A miniature companion face on the backpack makes the rear view expressive too.
    part(this.bag, 'soft', c.bag, [0, 0.009, -0.031], [0.535, 0.497, 0.24])
    oval(this.bag, c.trim, 0, 0.098, -0.145, 0.51, 0.283, 0.112)
    part(this.bag, 'soft', cream, [0, -0.074, -0.153], [0.444, 0.236, 0.095])
    ribbon(
      this.bag,
      [
        [-0.111, 0.228, 0],
        [-0.085, 0.302, 0],
        [0, 0.314, 0],
        [0.085, 0.302, 0],
        [0.111, 0.228, 0],
      ],
      0.026,
      c.bag,
    )
    for (const d of duo) {
      oval(this.bag, black, d * 0.071, -0.066, -0.204, 0.027, 0.042, 0.018)
      oval(this.bag, 0xff967b, d * 0.124, -0.101, -0.204, 0.054, 0.032, 0.012)
      oval(this.bag, cream, d * 0.282, -0.005, -0.042, 0.165, 0.09, 0.075, d * 0.476)
      oval(this.bag, cream, d * 0.265, -0.066, -0.048, 0.137, 0.072, 0.053, d * 0.406)
    }
    ribbon(
      this.bag,
      [
        [-0.026, -0.09, -0.208],
        [0, -0.106, -0.21],
        [0.026, -0.09, -0.208],
      ],
      0.008,
      black,
    )
    glint(this.bag, 0, 0.136, -0.208, 0.125)
    this.bag.children.at(-1)!.rotation.y = Math.PI
    // Every facial feature is a real volume. The hood continues round the back.
    oval(this.head, c.base, 0, 0.038, -0.038, 1.09, 1.037, 0.995)
    oval(this.head, c.pale, 0, -0.019, 0.104, 1.078, 0.924, 0.863)
    oval(this.head, 0xfff0ce, 0, -0.029, 0.164, 1.024, 0.849, 0.804)
    part(this.head, skinGeo, skinMat, [0, -0.055, 0.222], [0.937, 0.739, 0.745])
    oval(this.head, hair, 0, 0.222, 0.247, 0.816, 0.291, 0.528)
    for (const d of duo) {
      oval(this.head, hair, d * 0.374, 0.06, 0.36, 0.098, 0.265, 0.136, 0.343 * d)
      const eye = group(this.head, d * 0.166, -0.083, 0.574)
      eye.rotation.y = d * 0.26
      eye.name = d < 0 ? 'Eye.R' : 'Eye.L'
      this.eyes.push(eye)
      oval(eye, paint(black, 0.1), 0, 0, 0, 0.093, 0.129, 0.057)
      oval(eye, 0x764332, 0, -0.029, 0.019, 0.065, 0.051, 0.021)
      oval(eye, paint(0xffffff, -1), -0.016, 0.025, 0.025, 0.031, 0.036, 0.014)
      oval(eye, paint(0xffecd1, -1), 0.017, -0.028, 0.029, 0.014, 0.016, 0.009)
      oval(this.head, hair, d * 0.182, 0.034, 0.555, 0.079, 0.023, 0.027, -0.19 * d)
      const ear = group(this.head, d * 0.348, 0.37, -0.076)
      this.ears.push(ear)
      ear.name = d < 0 ? 'Ear.R' : 'Ear.L'
      ear.rotation.z = -d * 0.56
      const height = suit === 2 ? 0.57 : 0.251
      oval(ear, c.base, 0, height * 0.28, 0, suit === 2 ? 0.221 : 0.275, height, 0.205)
      oval(ear, suit === 1 ? 0xfff3d8 : 0xffc37e, 0, height * 0.3, 0.047, 0.164, height * 0.72, 0.15)
      if (suit === 1) oval(ear, black, 0, 0.1, 0.118, 0.077, 0.092, 0.031)
    }
    for (const [x, y, rz, w] of [
      [-0.263, 0.172, 0.69, 0.213],
      [-0.128, 0.205, 0.49, 0.236],
      [0.025, 0.196, -0.67, 0.235],
      [0.166, 0.19, -0.71, 0.204],
      [0.286, 0.17, -0.57, 0.176],
    ]) {
      oval(this.head, hair, x, y, 0.502 - Math.abs(x) * 0.226, w, 0.182, 0.14, rz)
    }
    oval(this.head, 0xffae83, 0, -0.146, 0.593, 0.049, 0.035, 0.024)
    ribbon(
      this.head,
      [
        [-0.052, -0.198, 0.564],
        [-0.034, -0.218, 0.563],
        [0, -0.228, 0.56],
        [0.034, -0.218, 0.563],
        [0.052, -0.198, 0.564],
      ],
      0.011,
      0x672b2b,
    )
    if (suit !== 2) {
      ribbon(
        this.sprout,
        [
          [0, 0, 0],
          [0.014, 0.112, 0],
          [0.045, 0.193, 0],
        ],
        0.023,
        0x65753a,
      )
      oval(this.sprout, c.trim, 0.123, 0.181, -0.006, 0.255, 0.109, 0.128, 0.43)
      oval(this.sprout, 0x91c645, -0.077, 0.112, 0.018, 0.21, 0.097, 0.112, -0.49)
    } else {
      oval(this.sprout, cream, 0, 0.044, 0.029, 0.18, 0.137, 0.17)
    }
    glint(this.head, -0.382, 0.317, 0.208, 0.153)
    this.buildRide()
    // One coloured surface per animated joint keeps the detailed face affordable.
    for (const node of [
      this.head,
      this.torso,
      this.bag,
      ...this.arms,
      ...this.feet,
      ...this.ears,
      this.sprout,
      this.scooter,
      ...this.wheels,
    ])
      fuse(node)
    for (const e of this.eyes) fuse(e)
    this.scooter.visible = false
    this.pose(0, 0, 'normal', 0)
  }
  private buildRide() {
    const m = this.scooter
    m.name = 'Kick scooter'
    part(m, 'soft', 0x238685, [0, 0.155, 0.012], [0.39, 0.114, 1.1])
    part(m, 'soft', 0xffb949, [0, 0.213, 0.01], [0.35, 0.033, 0.81])
    for (const d of duo) {
      const wheel = group(m, 0, 0.143, 0.506 * d)
      this.wheels.push(wheel)
      part(
        wheel,
        new T.TorusGeometry(0.112, 0.043, 8, 24),
        0x303144,
        [0, 0, 0],
        [1, 1, 1],
        [0, Math.PI / 2, 0],
      )
      part(wheel, 'tube', 0xffb840, [0, 0, 0], [0.153, 0.082, 0.153], [0, 0, Math.PI / 2])
      part(wheel, 'tube', 0x425868, [0, 0, 0], [0.054, 0.116, 0.054], [0, 0, Math.PI / 2])
    }
    part(m, 'tube', 0x13615d, [0, 0.542, 0.438], [0.052, 0.81, 0.052], [-0.212, 0, 0])
    part(m, 'tube', 0x2e947b, [0, 0.93, 0.351], [0.052, 0.807, 0.052], [0, 0, Math.PI / 2])
    for (const d of duo)
      part(m, 'tube', 0x425664, [0.345 * d, 0.93, 0.351], [0.081, 0.19, 0.081], [0, 0, Math.PI / 2])
    oval(m, 0xffcc36, 0, 0.798, 0.41, 0.227, 0.227, 0.143)
    glint(m, 0, 0.805, 0.487, 0.147, 0xfffbd0)
  }
  pose(t: number, speed: number, pose: Pose, air: number, dt = 1 / 60) {
    const ride = pose === 'ride',
      sit = pose === 'sit',
      dancing = pose === 'dance',
      floating = pose === 'float' || pose === 'fly'
    this.scooter.visible = ride
    this.running = mix(this.running, ride ? 0 : clamp(speed / 4, 0, 1), 1 - Math.exp(-12 * dt))
    const run = this.running
    this.phase += dt * (5 + Math.min(speed, 8) * 1.31)
    const stride = Math.sin(this.phase) * run,
      hop = Math.sin(t * 7.9),
      breath = Math.sin(t * 3.2)
    const lean = ride ? 0.076 : sit ? -0.106 : run * 0.14
    this.rig.position.y =
      (ride ? 0.216 : sit ? 0.115 : 0) +
      (dancing ? 0.12 * Math.abs(hop) : 0) +
      Math.abs(stride) * 0.042 +
      air / mascotScale
    this.torso.position.y = 0.585 + breath * 0.009
    this.torso.rotation.set(
      lean,
      -stride * 0.068,
      dancing ? 0.16 * hop : -stride * 0.064 + breath * 0.017,
    )
    this.head.rotation.set(
      0.014 - lean * 0.26 + breath * 0.027 + Math.sin(this.phase * 2) * run * 0.036,
      Math.sin(t * 1.29) * 0.11 * (1 - run),
      Math.sin(t * 1.65) * 0.045 - stride * 0.055,
    )
    this.bag.rotation.z = -stride * 0.12
    this.bag.position.y = 0.028 + Math.abs(stride) * 0.046
    const blink = Math.min(1, Math.abs(((t + 1.14) % 3.75) - 1.875) * 12.5)
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1
      this.eyes[i].scale.y = 0.072 + 0.928 * blink
      this.ears[i].rotation.z = -d * (0.56 + breath * 0.028 + stride * 0.08 + (ride ? 0.09 : 0))
      const foot = this.feet[i],
        step = !(ride || sit || floating || air > 0 || dancing)
      const swing = Math.max(0, Math.cos(this.phase) * d) * run
      foot.rotation.x = sit
        ? -1.37
        : ride
          ? d * 0.31
          : air > 0 || floating
            ? d * 0.44
            : dancing
              ? hop * 0.38 * d
              : -stride * 0.344 * d + 0.28 * swing
      foot.position.z = 0.011 + (step ? stride * d * 0.126 : 0)
      foot.position.y = 0.354 + (step ? swing * 0.134 - Math.abs(stride) * 0.042 : 0)
      if (step)
        foot.position.y += 0.154 * Math.abs(Math.sin(foot.rotation.x)) * (foot.rotation.x > 0 ? 1 : 0.62)
      const arm = this.arms[i]
      arm.rotation.x = ride ? -1.63 : sit ? -0.71 : d * stride * 0.854 - 0.106
      arm.rotation.z = d * (0.254 + Math.abs(stride) * 0.11 + breath * 0.038)
      if (ride) arm.rotation.z = 0
      if (pose === 'cheer' || dancing) {
        arm.rotation.z = d * (2.19 + hop * 0.34)
        arm.rotation.x = -0.53
      } else if (pose === 'wave' && i === 0) {
        arm.rotation.z = -1.89 - Math.sin(t * 9) * 0.3
        arm.rotation.x = -0.86
      } else if (floating || air > 0.06) arm.rotation.z = d * (1.34 + Math.sin(t * 9) * 0.16)
      if (ride) this.wheels[i].rotation.x += (dt * speed) / 0.15
    }
    this.sprout.rotation.z = 0.11 * breath + stride * 0.19
    this.shade.visible = !floating
    this.shade.scale.set(1.5 / (1 + air * 0.6), 0.94 / (1 + air * 0.59), 1)
  }
}

const fusedPaint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 })
function fuse(parent: T.Group) {
  const pos: number[] = [],
    nor: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const nv = v()
  for (const mesh of [...parent.children]) {
    if (!(mesh instanceof T.Mesh)) continue
    const m = mesh.material
    if (!(m instanceof T.MeshStandardMaterial) || m.vertexColors) continue
    mesh.updateMatrix()
    const g = mesh.geometry as T.BufferGeometry,
      normal = new T.Matrix3().getNormalMatrix(mesh.matrix)
    const base = pos.length / 3
    for (let i = 0; i < g.attributes.position.count; i++) {
      nv.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrix)
      pos.push(nv.x, nv.y, nv.z)
      nv.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(normal).normalize()
      nor.push(nv.x, nv.y, nv.z)
      colors.push(m.color.r, m.color.g, m.color.b)
    }
    if (g.index) for (const i of g.index.array) indices.push(base + i)
    else for (let k = 0; k < g.attributes.position.count; k++) indices.push(base + k)
    parent.remove(mesh)
  }
  if (!indices.length) return
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  part(parent, g, fusedPaint, [0, 0, 0])
}
