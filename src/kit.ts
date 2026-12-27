import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Point } from './geo'
export type V3 = [number, number, number]
export const tau = Math.PI * 2
export const up = new T.Vector3(0, 1, 0)
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const geo = {
  cube: new T.BoxGeometry(),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.094),
  ball: new T.SphereGeometry(0.5, 16, 12),
  pebble: new T.IcosahedronGeometry(0.5, 1),
  cluster: new T.IcosahedronGeometry(0.5, 0),
  trunk: new T.CylinderGeometry(0.348, 0.5, 1, 8),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  disc: new T.CylinderGeometry(0.5, 0.5, 1, 48),
  cone: new T.ConeGeometry(0.5, 1, 10),
  plane: new T.PlaneGeometry(),
  puff: new T.SphereGeometry(0.5, 10, 7),
  leaf: new T.OctahedronGeometry(0.5),
}
export type Form = keyof typeof geo
export const staticMat = new T.MeshStandardMaterial({ roughness: 0.76, metalness: 0.034 })
export const shine = new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.18 })
export const ink = new T.MeshBasicMaterial({ side: T.DoubleSide })
export const bloom = new T.MeshLambertMaterial({ side: T.DoubleSide })
export const floorMat = new T.MeshLambertMaterial({
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
})
export function texture(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true,
) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!, width, height)
  const tex = new T.CanvasTexture(c)
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const white = 'white'
const shadeMap = texture(128, 128, (g) => {
  const a = g.createRadialGradient(64, 64, 2, 64, 64, 64)
  a.addColorStop(0, white)
  a.addColorStop(0.45, 'rgba(255,255,255,.72)')
  a.addColorStop(0.8, 'rgba(255,255,255,.2)')
  a.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = a
  g.fillRect(0, 0, 128, 128)
})
export const shade = new T.MeshBasicMaterial({
  map: shadeMap,
  color: 0x252142,
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -2,
})
export function shadow(parent: T.Object3D, x: number, y: number, z: number, w: number, d: number) {
  const m = new T.Mesh(geo.plane, shade)
  m.position.set(x, y, z)
  m.scale.set(w, d, 1)
  m.rotation.x = -Math.PI / 2
  m.renderOrder = 2
  parent.add(m)
  return m
}
const mats = new Map<string, T.Material>()
export function paint(color: string | number, gloss = 0) {
  const key = color + '_' + gloss
  if (!mats.has(key))
    mats.set(
      key,
      gloss < 0
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({
            color,
            roughness: gloss > 0 ? 0.28 : 0.78,
            metalness: gloss > 0 ? 0.12 : 0.01,
          }),
    )
  return mats.get(key)!
}
export function part(
  parent: T.Object3D,
  form: Form | T.BufferGeometry,
  color: T.Material | number | string,
  at: V3,
  dim: V3 = [1, 1, 1],
  rot: V3 = [0, 0, 0],
  cast = true,
) {
  const obj = new T.Mesh(
    typeof form === 'string' ? geo[form] : form,
    color instanceof T.Material ? color : paint(color),
  )
  obj.position.set(...at)
  obj.scale.set(...dim)
  obj.rotation.set(...rot)
  obj.receiveShadow = true
  obj.castShadow = cast
  parent.add(obj)
  return obj
}
interface Piece {
  m: T.Matrix4
  c: T.Color
}
type Bucket = { g: T.BufferGeometry; mat: T.Material; pieces: Piece[]; cast: boolean }
/** Groups by geometry/material and region, so a street full of bollards costs a handful of draw calls. */
export class Batch {
  private bags = new Map<string, Bucket>()
  private m = new T.Object3D()
  constructor(
    public parent: T.Object3D,
    public grid = 0,
  ) {}
  push(
    form: Form | T.BufferGeometry,
    c: number | string,
    m: T.Matrix4,
    mat: T.Material = staticMat,
    cast = true,
  ) {
    const g = typeof form === 'string' ? geo[form] : form
    const k =
      g.uuid +
      mat.uuid +
      Number(cast) +
      (this.grid
        ? ':' + Math.round(m.elements[12] / this.grid) + ':' + Math.round(m.elements[14] / this.grid)
        : '')
    let bag = this.bags.get(k)
    if (!bag) {
      bag = { g, mat, pieces: [], cast }
      this.bags.set(k, bag)
    }
    bag.pieces.push({ c: new T.Color(c), m: m.clone() })
  }
  shape(
    form: Form | T.BufferGeometry,
    c: number | string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    mat: T.Material = staticMat,
    cast = true,
  ) {
    this.m.rotation.set(rx, ry, rz, 'YXZ')
    this.m.scale.set(w, h, d)
    this.m.position.set(x, y, z)
    this.m.updateMatrix()
    this.push(form, c, this.m.matrix, mat, cast)
  }
  box(
    c: number | string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
    mat: T.Material = staticMat,
    cast = true,
  ) {
    this.shape('cube', c, x, y, z, w, h, d, 0, turn, 0, mat, cast)
  }
  soft(
    c: number | string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
    mat: T.Material = staticMat,
  ) {
    this.shape('soft', c, x, y, z, w, h, d, 0, turn, 0, mat)
  }
  ball(
    c: number | string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    mat: T.Material = staticMat,
  ) {
    this.shape('ball', c, x, y, z, w, h, d, 0, 0, 0, mat)
  }
  post(
    c: number | string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    mat: T.Material = staticMat,
    cast = true,
  ) {
    this.shape('tube', c, x, y, z, r * 2, h, r * 2, 0, 0, 0, mat, cast)
  }
  bar(
    c: number | string,
    a: V3,
    b: V3,
    thickness: number,
    form: Form = 'tube',
    mat: T.Material = staticMat,
    cast = true,
    w = thickness,
  ) {
    const d = v(...b).sub(v(...a))
    this.m.position.set(...a).addScaledVector(d, 0.5)
    this.m.scale.set(thickness, d.length(), w)
    this.m.quaternion.setFromUnitVectors(up, d.normalize())
    this.m.updateMatrix()
    this.push(form, c, this.m.matrix, mat, cast)
  }
  line(
    c: number | string,
    a: Point,
    b: Point,
    y: number,
    w: number,
    h = 0.025,
    mat: T.Material = floorMat,
    cast = false,
  ) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    this.box(
      c,
      (a[0] + b[0]) / 2,
      y,
      (a[1] + b[1]) / 2,
      Math.hypot(dx, dz) + 0.012,
      h,
      w,
      -Math.atan2(dz, dx),
      mat,
      cast,
    )
  }
  ao(x: number, z: number, w: number, d = w, y = 0.089, turn = 0) {
    this.shape('plane', 0xffffff, x, y, z, w, d, 1, -Math.PI / 2, turn, 0, shade, false)
  }
  flush() {
    for (const bag of this.bags.values()) {
      const mesh = new T.InstancedMesh(bag.g, bag.mat, bag.pieces.length)
      for (const [idx, p] of bag.pieces.entries()) {
        mesh.setMatrixAt(idx, p.m)
        mesh.setColorAt(idx, p.c)
      }
      mesh.castShadow = bag.cast
      mesh.receiveShadow = bag.mat !== ink
      mesh.computeBoundingSphere()
      if (bag.mat === shade) mesh.renderOrder = 1
      this.parent.add(mesh)
    }
    this.bags.clear()
  }
}
export function makeMesh(
  parent: T.Object3D,
  g: T.BufferGeometry,
  mat: T.Material,
  cast = true,
  receive = true,
) {
  const mesh = new T.Mesh(g, mat)
  mesh.castShadow = cast
  mesh.receiveShadow = receive
  parent.add(mesh)
  return mesh
}
export function pathGeometry(pts: V3[], r: number, closed = false, sides = 7, steps = 0) {
  const c = new T.CatmullRomCurve3(
    pts.map((p) => v(...p)),
    closed,
  )
  return new T.TubeGeometry(c, steps || Math.max(8, (pts.length - 1) * 5), r, sides, closed)
}
export function ribbon(
  parent: T.Object3D,
  pts: V3[],
  r: number,
  c: T.Material | number | string,
  closed = false,
) {
  return part(parent, pathGeometry(pts, r, closed), c, [0, 0, 0])
}
export class Surfaces {
  pos: number[] = []
  nor: number[] = []
  uv: number[] = []
  data: number[] = []
  ids: number[] = []
  colors: number[] = []
  vertex(x: number, y: number, z: number, n: V3, u: number, w: number, attrs?: V3, c?: T.Color) {
    const i = this.pos.length / 3
    this.pos.push(x, y, z)
    this.nor.push(...n)
    this.uv.push(u, w)
    if (attrs) this.data.push(...attrs)
    if (c) this.colors.push(c.r, c.g, c.b)
    return i
  }
  horizontal(poly: Point[], y: number, color: number | string, attrs?: V3) {
    const vectors = poly.map(([x, z]) => new T.Vector2(x, z)),
      tri = T.ShapeUtils.triangulateShape(vectors, [])
    const s = this.pos.length / 3,
      c = new T.Color(color)
    for (const { x, y: z } of vectors) this.vertex(x, y, z, [0, 1, 0], x, z, attrs, c)
    for (const t of tri) this.ids.push(s + t[2], s + t[1], s + t[0])
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (this.data.length) g.setAttribute('facade', new T.Float32BufferAttribute(this.data, 3))
    if (this.colors.length) g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.ids)
    g.computeBoundingSphere()
    return g
  }
}
export const typeface = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const boards = new Map<string, T.MeshBasicMaterial>()
export function sign(
  parent: T.Object3D,
  text: string,
  at: V3,
  w: number,
  h: number,
  bg: string,
  fg = '#fff',
  turn = 0,
  sub = '',
  accent = '',
) {
  const id = [text, bg, fg, (w / h).toFixed(2), sub, accent].join('|')
  let mat = boards.get(id)
  if (!mat) {
    const tex = texture(Math.min(1024, Math.max(128, Math.round((156 * w) / h))), 156, (g, W, H) => {
      if (bg) {
        g.fillStyle = bg
        g.fillRect(0, 0, W, H)
      }
      if (accent) {
        g.fillStyle = accent
        g.fillRect(0, H * 0.918, W, H * 0.082)
      }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = fg
      g.font = '800 ' + (sub ? 74 : 99) + 'px ' + typeface
      g.fillText(text, W * 0.5, H * (sub ? 0.38 : 0.492), W * 0.89)
      if (sub) {
        g.font = '650 32px Arial,' + typeface
        g.fillText(sub, W * 0.5, H * 0.765, W * 0.86)
      }
    })
    mat = new T.MeshBasicMaterial({
      map: tex,
      transparent: !bg,
      depthWrite: !!bg,
      side: T.DoubleSide,
      alphaTest: 0.28,
    })
    boards.set(id, mat)
  }
  return part(parent, 'plane', mat, at, [w, h, 1], [0, turn, 0], false)
}
