import * as T from 'three'
import { Surfaces, tau, texture, up, v } from './kit'
import { materialMap } from './materials'
import { random } from './geo'
import { mix } from './space'

/** One twig per card. Crown geometry, including its shade, stays in world space. */
function spray(fine = false) {
  const r = random(fine ? 51 : 73)
  const tex = texture(512, 512, (g) => {
    const leaf = (x: number, y: number, a: number, l: number) => {
      const s = Math.round(142 + r() * 109)
      g.save()
      g.translate(x, y)
      g.rotate(a)
      const gradient = g.createLinearGradient(0, -0.26 * l, l, 0.28 * l)
      gradient.addColorStop(0, 'rgb(' + s * 0.53 + ' ' + s * 0.57 + ' ' + s * 0.49 + ')')
      gradient.addColorStop(0.43, 'rgb(' + s + ' ' + s + ' ' + s * 0.87 + ')')
      gradient.addColorStop(0.48, 'rgb(' + s * 0.84 + ' ' + s * 0.89 + ' ' + s * 0.72 + ')')
      gradient.addColorStop(1, 'rgb(255 253 211)')
      g.fillStyle = gradient
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(0.3 * l, -0.29 * l, 0.65 * l, -0.22 * l, l, 0)
      g.bezierCurveTo(0.5 * l, 0.28 * l, 0.22 * l, 0.24 * l, 0, 0)
      g.fill()
      g.restore()
    }
    const twig = (x: number, y: number, a: number, len: number, level: number) => {
      const endX = x + len * Math.cos(a),
        endY = y + len * Math.sin(a)
      g.lineWidth = [1.6, 3.2, 5.3][level]
      g.strokeStyle = level ? '#716747' : '#a69e6c'
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(endX, endY)
      g.stroke()
      const count = level ? 6 : 15
      for (let i = 0; i < count; i++) {
        const n = 0.14 + i * (0.81 / count),
          dir = a + (i % 2 ? 1 : -1) * (0.51 + r() * 0.84)
        const u = mix(x, endX, n),
          w = mix(y, endY, n)
        if (level) twig(u, w, dir, len * (0.413 + r() * 0.33), level - 1)
        else leaf(u, w, dir + (r() - 0.5) * 0.58, (0.26 + 0.28 * r()) * len)
      }
      if (!level) leaf(endX, endY, a, len * 0.44)
    }
    for (let i = 0; i < (fine ? 5 : 1); i++)
      twig(256 + (r() - 0.5) * 36, fine ? 277 : 357, i * 1.256637 - 1.52, fine ? 145 : 176, 2)
  })
  tex.anisotropy = 2
  return tex
}
function palmMap() {
  const r = random(7)
  const tex = texture(1024, 512, (g) => {
    for (let i = 0; i < 61; i++)
      for (const side of [-1, 1]) {
        const t = (i + r() * 0.5) / 61
        const x = 40 + t * 913,
          y = 256
        const m = (51 + 183 * Math.pow(Math.sin(t * Math.PI), 0.62)) * (0.72 + 0.24 * r())
        const dx = (0.54 + 0.18 * r() + 0.38 * t) * m
        const w = (12 + r() * 7) * (1 - 0.43 * t)
        const yy = y + m * side
        const l = 51 + r() * 33
        g.fillStyle = 'hsl(' + (78 + r() * 34) + ' 24% ' + l + '%)'
        g.beginPath()
        g.moveTo(x - w * 0.52, y)
        g.quadraticCurveTo(x + 0.129 * dx - w * 0.72, y + m * 0.62 * side, x + dx, yy)
        g.quadraticCurveTo(x + 0.135 * dx + w * 0.84, y + m * 0.59 * side, x + w * 0.65, y)
        g.closePath()
        g.fill()
        g.strokeStyle = 'rgba(235,245,217,.55)'
        g.lineWidth = 1.6
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + 0.135 * dx, y + m * 0.61 * side, x + dx, yy)
        g.stroke()
      }
    g.fillStyle = '#aaa672'
    g.beginPath()
    g.moveTo(0, 245)
    g.lineTo(1024, 257)
    g.lineTo(0, 266)
    g.fill()
  })
  return tex
}
function leaves(tex: T.Texture, alpha = 0.39) {
  const m = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: alpha,
    map: tex,
  })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  return m
}
const broad = leaves(spray(), 0.31),
  palm = leaves(palmMap(), 0.32),
  far = leaves(spray(true), 0.27)
const wood = new T.MeshLambertMaterial({ map: materialMap('japanese_camphor_bark'), vertexColors: true })
const rings = new T.MeshLambertMaterial({ map: materialMap('palm_tree_bark'), vertexColors: true })
const daylight = new T.Color(1, 1, 1)
type V = T.Vector3
function segment(s: Surfaces, a: V, b: V, r1: number, r2: number, n: number, shade = 0.62, length = 0) {
  const axis = b.clone().sub(a).normalize()
  const right = v(0, 0, 1).cross(axis).normalize(),
    fwd = axis.clone().cross(right)
  const c = daylight.clone().multiplyScalar(shade)
  const repeat = a.distanceTo(b) / 1.65
  for (let j = 0; j <= n; j++) {
    const t = (tau * j) / n
    const N = right.clone().multiplyScalar(Math.cos(t)).addScaledVector(fwd, Math.sin(t))
    const i = s.vertex(
      a.x + N.x * r1,
      a.y + N.y * r1,
      a.z + N.z * r1,
      N.toArray(),
      j / n,
      length,
      undefined,
      c,
    )
    s.vertex(
      b.x + N.x * r2,
      b.y + N.y * r2,
      b.z + N.z * r2,
      N.toArray(),
      j / n,
      length + repeat,
      undefined,
      c,
    )
    if (j) s.ids.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
  }
}
function panel(s: Surfaces, o: V, d: V, across: V, n: V, base: T.Color, tip: T.Color) {
  let i = 0
  for (let j = 0; j < 4; j++) {
    const top = j > 1,
      u = j % 2
    const p = o
      .clone()
      .addScaledVector(d, top ? 1 : 0)
      .addScaledVector(across, u - 0.5)
    i = s.vertex(p.x, p.y, p.z, n.toArray(), u, top ? 1 : 0, undefined, top ? tip : base)
  }
  s.ids.push(i - 3, i - 2, i, i - 3, i, i - 1)
}
type Tree = {
  wood?: T.BufferGeometry
  leaf: T.BufferGeometry
  petals?: T.BufferGeometry
  material: T.Material
  trunk?: T.Material
}
function canopy(lod: number): Tree {
  const r = random(56821),
    trunk = new Surfaces(),
    crown = new Surfaces(),
    florets = new Surfaces()
  const base = v(0, -0.15, 0),
    fork = v(0.13, 2.61, -0.19)
  if (lod < 2) {
    segment(trunk, base, fork, 0.256, 0.159, lod ? 6 : 10, 0.63)
    if (!lod)
      for (let i = 0; i < 7; i++) {
        const a = (tau * i) / 7
        segment(
          trunk,
          v(Math.cos(a) * 0.52, -0.076, Math.sin(a) * 0.52),
          v(0.065, 0.57, -0.08),
          0.104,
          0.133,
          5,
          0.55,
        )
      }
  } else segment(trunk, base, v(0.11, 4.86, 0), 0.27, 0.088, 4, 0.48)
  for (let j = 0; j < 11; j++) {
    const t = j / 11,
      theta = j * 2.4 + 0.5 * r(),
      spread = 2.69 * Math.sqrt(1 - t) * (0.84 + r() * 0.21)
    const dir = v(Math.cos(theta), 0, Math.sin(theta))
    const end = v()
      .copy(dir)
      .multiplyScalar(spread)
      .add(v(0.021, 3.94 + 2.33 * t + r() * 0.33, 0))
    const joint = fork
      .clone()
      .lerp(end, 0.55)
      .addScaledVector(dir, -0.25)
      .add(v(r() * 0.4, -0.03, r() * 0.44))
    if (lod === 0) {
      segment(trunk, fork, joint, 0.085 + r() * 0.052, 0.066, 6, 0.51)
      segment(trunk, joint, end, 0.071, 0.021, 5, 0.6)
    } else if (lod === 1 && j % 2 === 0) segment(trunk, fork, end, 0.122, 0.034, 5, 0.62)
    const num = lod === 0 ? 6 : lod === 1 ? 2 : 1
    if (lod === 2 && j % 2 === 0) continue
    for (let k = 0; k < num; k++) {
      const a = theta * 1.15 + 2.4 * k
      const leafDir = v(Math.cos(a), 0.18 + 0.77 * r(), Math.sin(a)).normalize()
      const branch = end.clone().addScaledVector(leafDir, (r() * 0.52 + 0.54) * (lod === 2 ? 0.28 : 1))
      if (!lod) segment(trunk, end.clone().lerp(joint, 0.22), branch, 0.028, 0.008, 4, 0.58)
      const len = (lod === 2 ? 4.84 : lod === 1 ? 3.37 : 2.24) + r() * 0.63
      const cards = lod === 2 ? 2 : lod === 1 ? 3 : 5
      for (let i = 0; i < cards; i++) {
        const angle = a + i * 2.399
        const unit = v(Math.cos(angle), 0.08 + r() * 0.96, Math.sin(angle)).normalize()
        const cross = v()
          .crossVectors(unit, up)
          .normalize()
          .applyAxisAngle(unit, (r() - 0.5) * 2.79)
        const normal = branch
          .clone()
          .sub(v(0, 4.4, 0))
          .multiplyScalar(0.6)
          .addScaledVector(unit, 0.8)
          .add(v(0, 1.39, 0))
          .normalize()
        const light = 0.49 + (0.47 * (branch.y - 3.85)) / 3.1 + r() * 0.32
        const start = branch.clone().addScaledVector(unit, -len * 0.553)
        panel(
          crown,
          start,
          unit.clone().multiplyScalar(len),
          cross.clone().multiplyScalar(len * 1.04),
          normal,
          daylight.clone().multiplyScalar(0.43 * light),
          daylight.clone().multiplyScalar(1.19 * light),
        )
        if ((!lod && i === 0) || (lod === 1 && k === 0 && i === 0)) {
          const flower = branch
            .clone()
            .addScaledVector(unit, 0.44)
            .add(v(0, 0.37, 0))
          panel(
            florets,
            flower,
            unit.clone().multiplyScalar(lod ? 0.97 : 0.78),
            cross.clone().multiplyScalar(lod ? 1.32 : 0.96),
            normal,
            daylight.clone().multiplyScalar(0.96),
            daylight.clone().multiplyScalar(1.49),
          )
        }
      }
    }
  }
  return {
    wood: trunk.build(),
    leaf: crown.build(),
    petals: lod < 2 ? florets.build() : undefined,
    material: lod === 0 ? broad : far,
    trunk: wood,
  }
}
function palmTree(lod: number): Tree {
  const r = random(97),
    trunk = new Surfaces(),
    crown = new Surfaces()
  let pos = v(0, -0.04, 0)
  let y = 0
  const sections = lod === 0 ? 15 : lod === 1 ? 6 : 2
  const radius = (t: number) => 0.19 + 0.133 * Math.exp(-t * 14) + 0.04 * Math.sin(Math.PI * t)
  for (let i = 1; i <= sections; i++) {
    const t = i / sections,
      p = v(0.35 * t * t, t * 7.64, 0.08 * Math.sin(t * Math.PI))
    segment(trunk, pos, p, radius((i - 1) / sections), radius(t), lod === 2 ? 5 : 10, 0.75, y)
    y += p.distanceTo(pos) / 1.65
    pos = p
  }
  const count = lod === 2 ? 11 : 23
  for (let j = 0; j < count; j++) {
    const a = j * 2.399,
      t = (j + 0.13) / count
    const dir = v(Math.cos(a), 0, Math.sin(a)),
      right = v().crossVectors(dir, up)
    const length = (3.53 + r() * 0.61) * (1 - 0.43 * t ** 4)
    const col = new T.Color().setRGB(0.64 + 0.47 * t, 0.52 + 0.77 * t, 0.62 + 0.55 * t)
    const steps = lod === 2 ? 3 : lod === 1 ? 8 : 14
    for (let i = 0; i <= steps; i++) {
      const f = i / steps
      const arch = Math.sin(f * 2.11) * (0.99 - 0.28 * t) + f * f * (-1.11 + 0.77 * t)
      const slope = Math.sin((t - 0.53) * 1.45) * f + arch * 0.56
      const center = pos
        .clone()
        .addScaledVector(dir, length * f)
        .add(v(0, 0.32 * t + slope * length, 0))
      for (let side = -1; side <= 1; side++) {
        const span = length * (0.16 + 0.051 * t) * side
        const p = center.clone().addScaledVector(right, span)
        p.y -= Math.abs(span) * (0.29 + f * 0.41)
        const n = v(0, 1, 0)
          .addScaledVector(right, side * 0.37)
          .addScaledVector(dir, f - 0.34)
          .normalize()
        const k = crown.vertex(
          p.x,
          p.y,
          p.z,
          n.toArray(),
          f,
          (side + 1) / 2,
          undefined,
          col.clone().multiplyScalar((1.1 - 0.24 * Math.abs(side)) * (0.49 + 0.52 * f)),
        )
        if (i && side > -1) crown.ids.push(k - 4, k - 1, k, k - 4, k, k - 3)
      }
      if (lod === 0 && i > 0 && i < steps * 0.54) {
        const f0 = (i - 1) / steps
        const prev = pos.clone().addScaledVector(dir, length * f0)
        prev.y +=
          0.32 * t +
          length *
            (Math.sin((t - 0.53) * 1.45) * f0 +
              (Math.sin(f0 * 2.11) * (0.99 - 0.28 * t) + f0 * f0 * (-1.11 + 0.77 * t)) * 0.56)
        segment(trunk, prev, center, 0.051 * (1 - f0), 0.051 * (1 - f), 4, 0.85)
      }
    }
  }
  return { leaf: crown.build(), wood: trunk.build(), material: palm, trunk: rings }
}
function bush(lod: number): Tree {
  const s = new Surfaces(),
    r = random(728)
  for (let i = 0; i < (lod === 0 ? 43 : lod === 1 ? 16 : 5); i++) {
    const t = i * 2.4,
      f = r(),
      u = v(Math.cos(t), 0, Math.sin(t))
    const p = u
      .clone()
      .multiplyScalar(0.16 * f)
      .add(v(0, 0.01, 0))
    const a = u
      .clone()
      .multiplyScalar(0.5 * f + 0.06)
      .add(v(0, 0.94 - 0.41 * f, 0))
    const across = v()
      .crossVectors(u, up)
      .multiplyScalar(0.799 + r() * 0.369)
    across.applyAxisAngle(a.clone().normalize(), (r() - 0.5) * 2.28)
    const n = v(0, 1, 0)
      .addScaledVector(u, f * 0.75)
      .normalize()
    panel(
      s,
      p,
      a,
      across,
      n,
      new T.Color(0.19, 0.25, 0.12),
      daylight.clone().multiplyScalar(0.65 + r() * 0.61),
    )
  }
  return { leaf: s.build(), material: lod ? far : broad }
}

const prototypes = [canopy, palmTree, bush].map((build) => [build(0), build(1), build(2)])
type Plant = { x: number; z: number; matrix: T.Matrix4; dye: T.Color; flower?: T.Color }
type Layer = { leaf: T.InstancedMesh; branches?: T.InstancedMesh; flowers?: T.InstancedMesh }

export class Grove {
  private rows: Plant[][] = [[], [], []]
  private meshes: Layer[][] = []
  private old = v(-1e5, 0, 0)
  constructor(public scene: T.Object3D) {}
  plant(
    type: number,
    x: number,
    y: number,
    z: number,
    r: number,
    sx: number,
    sy: number,
    sz: number,
    paint: number,
    petal?: number,
  ) {
    const matrix = new T.Matrix4()
      .makeRotationY(r)
      .scale(v(sx, sy, sz))
      .setPosition(x, y, z)
    const dye = new T.Color(paint).multiplyScalar(type === 2 ? 1.54 : 1.45)
    this.rows[type].push({
      x,
      z,
      matrix,
      dye,
      flower: petal ? new T.Color(petal).multiplyScalar(1.85) : undefined,
    })
  }
  update(cam: T.Vector3, quality = 1) {
    if (!this.meshes.length) {
      this.meshes = this.rows.map((plants, t) =>
        prototypes[t].map((mod, l) => {
          const make = (geo: T.BufferGeometry, m: T.Material) => {
            const mesh = new T.InstancedMesh(geo, m, Math.max(1, plants.length))
            mesh.castShadow = l < 2
            mesh.receiveShadow = l === 0
            mesh.frustumCulled = false
            mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
            mesh.name = ['乔木', '棕榈', '绿篱'][t] + '/LOD' + l
            mesh.count = 0
            this.scene.add(mesh)
            return mesh
          }
          return {
            leaf: make(mod.leaf, mod.material),
            branches: mod.wood ? make(mod.wood, mod.trunk!) : undefined,
            flowers: mod.petals ? make(mod.petals, broad) : undefined,
          }
        }),
      )
    }
    if (this.old.distanceToSquared(cam) < 4) return
    this.old.copy(cam)
    this.meshes.forEach((lods, t) => {
      for (const { leaf, branches, flowers } of lods) {
        leaf.count = 0
        if (branches) branches.count = 0
        if (flowers) flowers.count = 0
      }
      const n = (t === 2 ? 28 : 51) * quality,
        m = (t === 2 ? 83 : t === 1 ? 276 : 157) * quality
      const far = t === 2 ? 278 : t === 1 ? 925 : 1790
      for (const plant of this.rows[t]) {
        const d2 = (plant.x - cam.x) ** 2 + (plant.z - cam.z) ** 2 + cam.y ** 2
        if (d2 > far * far) continue
        const { leaf, branches, flowers } = lods[d2 < n * n ? 0 : d2 < m * m ? 1 : 2]
        leaf.setMatrixAt(leaf.count, plant.matrix)
        leaf.setColorAt(leaf.count++, plant.dye)
        if (branches) branches.setMatrixAt(branches.count++, plant.matrix)
        if (flowers && plant.flower) {
          flowers.setMatrixAt(flowers.count, plant.matrix)
          flowers.setColorAt(flowers.count++, plant.flower)
        }
      }
      for (const { leaf, branches, flowers } of lods)
        for (const mesh of [leaf, branches, flowers])
          if (mesh) {
            mesh.visible = mesh.count > 0
            if (!mesh.visible) continue
            for (const buf of [mesh.instanceMatrix, mesh.instanceColor])
              if (buf) {
                buf.clearUpdateRanges()
                buf.addUpdateRange(0, mesh.count * buf.itemSize)
                buf.needsUpdate = true
              }
          }
    })
  }
}
