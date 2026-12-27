import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Surfaces, v, tau, up, type V3 } from './kit'
import type { Weather } from './sky'

const shapes = {
  box: new T.BoxGeometry(),
  rounded: new RoundedBoxGeometry(1, 1, 1, 1, 0.19),
  ball: new T.SphereGeometry(0.5, 10, 8),
  cap: new T.SphereGeometry(0.5, 12, 5, 0, tau, 0, Math.PI * 0.554),
  post: new T.CylinderGeometry(0.5, 0.5, 1, 16),
  pipe: new T.CylinderGeometry(0.5, 0.5, 1, 7),
  taper: new T.CylinderGeometry(0.406, 0.5, 1, 10),
  cone: new T.ConeGeometry(0.5, 1, 14),
}
/** Combine the parts of one rigid component while retaining per-vertex colour. */
export class Detail {
  s = new Surfaces()
  node = new T.Object3D()
  add(
    g: keyof typeof shapes | T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    light = 0,
  ) {
    const o = this.node
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.scale.set(w, h, d)
    o.updateMatrix()
    this.merge(typeof g === 'string' ? shapes[g] : g, c, light)
  }
  bar(c: number, p: V3, q: V3, diam: number, shape: 'pipe' | 'box' | 'taper' = 'pipe', light = 0) {
    const o = this.node,
      delta = v(...q).sub(v(...p))
    o.position
      .copy(delta)
      .multiplyScalar(0.5)
      .add(v(...p))
    o.scale.set(diam, delta.length(), diam)
    o.quaternion.setFromUnitVectors(up, delta.normalize())
    o.updateMatrix()
    this.merge(shapes[shape], c, light)
  }
  private merge(g: T.BufferGeometry, c: number, light = 0) {
    const { s, node } = this,
      n = v(),
      p = v(),
      color = new T.Color(c < 0 ? 0xffffff : c)
    const norm = new T.Matrix3().getNormalMatrix(node.matrix)
    const from = s.pos.length / 3
    const count = g.attributes.position.count
    for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(node.matrix)
      n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(norm).normalize()
      s.vertex(p.x, p.y, p.z, n.toArray(), c < 0 ? 1 : 0, light, undefined, color)
    }
    if (g.index) for (const i of g.index.array) s.ids.push(i + from)
    else for (let i = 0; i < count; i++) s.ids.push(i + from)
  }
  /** Rows of rounded horizontal sections, described from bottom to top. */
  loft(c: number, rows: Array<[number, number, number, number, number]>, steps = 4) {
    const positions: number[] = [],
      indices: number[] = []
    const n = 4 * (steps + 1)
    for (const [y, w, rear, front, r] of rows) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i <= steps; i++) {
          const a = ((j + i / steps) * Math.PI) / 2,
            q = positions.length / 3
          positions.push(
            (j === 0 || j === 3 ? w - r : r - w) + r * Math.cos(a),
            y,
            (j < 2 ? front - r : rear + r) + r * Math.sin(a),
          )
          if (q >= n) {
            const k = q % n === n - 1 ? q + 1 - n : q + 1
            indices.push(q - n, q, k, k, k - n, q - n)
          }
        }
    }
    const top = positions.length / 3 - n
    for (let j = 1; j < n - 1; j++) indices.push(0, j, j + 1, top, top + j + 1, top + j)
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    this.add(geom, c, 0, 0, 0, 1, 1, 1)
  }
  get() {
    return this.s.build()
  }
}
export function detailMaterial(sky: Weather, car = false) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: car ? 0.31 : 0.74,
    metalness: car ? 0.206 : 0.03,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.night = sky.u.night
    s.vertexShader =
      'varying float lamps;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
   #include <color_vertex>
   lamps=uv.y;
   #ifdef USE_INSTANCING_COLOR
    vColor.rgb=mix(color.rgb,vColor.rgb,uv.x);
   #endif
  `,
      )
    s.fragmentShader =
      'varying float lamps; uniform float night;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*lamps*(.164+night*1.795);
  `,
      )
  }
  mat.forceSinglePass = true
  return mat
}
export class Copies {
  mesh: T.InstancedMesh
  collar = new T.Color()
  constructor(
    scene: T.Object3D,
    geometry: T.BufferGeometry,
    mat: T.Material,
    max: number,
    name: string,
    shadows = true,
  ) {
    const mesh = (this.mesh = new T.InstancedMesh(geometry, mat, max))
    mesh.frustumCulled = false
    mesh.name = name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = mesh.receiveShadow = shadows
    mesh.count = 0
    scene.add(mesh)
  }
  add(m: T.Matrix4, tint = 0xffffff) {
    const mesh = this.mesh
    mesh.setMatrixAt(mesh.count, m)
    mesh.setColorAt(mesh.count++, this.collar.set(tint))
  }
  reset() {
    this.mesh.count = 0
  }
  update() {
    const m = this.mesh
    m.visible = !!m.count
    if (m.count) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
