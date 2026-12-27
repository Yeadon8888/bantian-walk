import * as T from 'three'
import { Batch, group, part, ink, staticMat, shine, tau, up, v } from './kit'
import { Space, mix, clamp } from './space'
import { glow, wash } from './lighting'
import { star } from './doll'
import type { AudioBus } from './soundtrack'
import type { Weather } from './sky'

const brass = 0xf4bc57,
  stone = 0xe1d7c5,
  carbon = 0x273d4a,
  light = 0xffedb5,
  origin = 74
const notes = [
  0, 4, 7, 9, 11, 9, 8, -1, 7, 4, 2, 4, 7, -1, 4, -1, 5, 7, 9, 12, 11, 9, 7, 4, 5, 2, 0, 2, 7, -1, -1, -1,
]
const beat = 0.293
const nozzles = 20
const directions = Array.from({ length: nozzles }, (_, i) => ({
  c: Math.cos((tau * i) / nozzles),
  s: Math.sin((tau * i) / nozzles),
}))
const length = 36
/** A rotating orrery with a fixed bezel. Each jet is a ballistic arc with a moving spray of droplets. */
export class Plaza {
  on = false
  private flow = 0
  private age = 0
  private note = -1
  private sphere: T.Group
  private inner: T.Group
  private jets: T.Group
  private jetsBody: T.InstancedMesh
  private drops: T.InstancedMesh
  private brassMaterial = new T.MeshStandardMaterial({
    color: 0xf2b555,
    metalness: 0.44,
    roughness: 0.215,
  })
  private sunMaterial = new T.MeshStandardMaterial({
    color: 0xffb539,
    metalness: 0.19,
    emissive: 0xff941e,
    emissiveIntensity: 0.283,
    roughness: 0.245,
  })
  private splash = new T.MeshBasicMaterial({
    color: 0xc3f8ff,
    transparent: true,
    opacity: 0.675,
    depthWrite: false,
  })
  private star: T.Mesh
  private lens: T.Mesh
  constructor(root: T.Group, b: Batch, s: Space) {
    this.jets = group(root)
    this.sphere = group(root, 0, 2.38)
    this.inner = group(this.sphere)
    root.position.set(0, 0, origin)
    const cylinder = (r: number, y: number, h: number, c: number, mat: T.Material = staticMat) => {
      b.shape('disc', c, 0, y, origin, r * 2, h, r * 2, 0, 0, 0, mat)
    }
    const ring = (
      o: T.Object3D,
      y: number,
      r: number,
      thick: number,
      mat: T.Material | number,
      ax = Math.PI * 0.5,
      az = 0,
    ) => {
      return part(o, new T.TorusGeometry(r, thick, 8, 96), mat, [0, y, 0], [1, 1, 1], [ax, 0, az])
    }
    // Jointed granite coping, brass edge, recessed lights and radial pavement.
    cylinder(6.95, 0.036, 0.013, 0x889396)
    cylinder(6.8, 0.045, 0.015, 0xb0b4af)
    cylinder(6.11, 0.057, 0.018, 0x848984)
    cylinder(6.03, 0.07, 0.016, 0xb1aca0)
    cylinder(4.62, 0.086, 0.026, 0x7c8180)
    for (let i = 0; i < 80; i++) {
      const a = (i * tau) / 80,
        x = Math.sin(a),
        z = Math.cos(a)
      const slab = (
        r: number,
        y: number,
        w: number,
        h: number,
        d: number,
        c: number,
        m: T.Material = staticMat,
      ) => {
        b.box(c, x * r, y, origin + z * r, w, h, d, a, m, false)
      }
      slab(5.59, 0.081, 0.025, 0.011, 2.41, 0x727d7e)
      slab(4.174, 0.225, 0.327, 0.33, 0.343, carbon)
      slab(4.18, 0.302, 0.329, 0.036, 0.401, brass, shine)
      slab(4.18, 0.409, 0.325, 0.168, 0.491, [stone, 0xdccebe, 0xd8cdb7][i % 3])
      if (!(i % 5)) {
        slab(4.47, 0.105, 0.28, 0.027, 0.115, light, ink)
        wash(b, x * 4.57, origin + z * 4.57, 2.6, 0xffb85d, 0.46, 0.108)
      }
    }
    ring(root, 0.466, 3.946, 0.045, this.brassMaterial)
    ring(root, 0.329, 4.384, 0.019, ink)
    for (const [r, y, h, c] of [
      [0.92, 0.207, 0.224, carbon],
      [0.874, 0.364, 0.098, brass],
      [0.845, 0.458, 0.113, light],
      [0.794, 0.582, 0.159, carbon],
      [0.665, 0.687, 0.055, brass],
    ])
      cylinder(r, y, h, c, c === light ? ink : shine)
    for (let j = 0; j < 40; j++) {
      const a = (j * tau) / 40
      b.post(brass, 0.781 * Math.cos(a), 0.488, origin + 0.781 * Math.sin(a), 0.031, 0.283, shine)
    }
    this.lens = ring(root, 0.816, 0.497, 0.036, light)
    // Annulus and tilted ecliptic rules frame the star without hiding the skyline.
    ring(root, 2.351, 1.697, 0.065, this.brassMaterial, 0.104)
    ring(root, 2.351, 1.597, 0.019, this.brassMaterial, 0.104)
    const marks = new Batch(group(root, 0, 2.351))
    marks.parent.rotation.x = 0.104
    for (let i = 0; i < 72; i++) {
      const a = (i * tau) / 72
      marks.shape(
        'cube',
        brass,
        Math.cos(a) * 1.646,
        Math.sin(a) * 1.646,
        0,
        0.085,
        i % 6 ? 0.017 : 0.053,
        0.037,
        0,
        0,
        a,
        shine,
        false,
      )
      if (i % 6 === 0) {
        marks.ball(light, Math.cos(a) * 1.699, Math.sin(a) * 1.699, 0, 0.125, 0.125, 0.125, ink)
      }
    }
    marks.flush()
    ring(this.sphere, 0, 1.461, 0.039, this.brassMaterial, 1.13)
    ring(this.sphere, 0, 1.392, 0.024, this.brassMaterial, 1.13)
    ring(this.inner, 0, 1.21, 0.038, this.brassMaterial, -0.77)
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4 + 0.42,
        r = 1.458
      const p = part(this.sphere, 'ball', i === 1 ? 0x1ba999 : i === 0 ? 0xf27947 : this.sunMaterial, [
        r * Math.cos(a),
        r * Math.sin(a) * Math.cos(1.13),
        r * Math.sin(a) * Math.sin(1.13),
      ])
      p.scale.setScalar(i === 1 ? 0.362 : i === 0 ? 0.253 : 0.2)
    }
    this.star = part(this.inner, star, this.sunMaterial, [0, 0, 0], [1.79, 1.79, 2.21])
    for (const side of [-1, 1]) {
      part(this.star, star, this.brassMaterial, [0, 0, 0.076 * side], [0.83, 0.83, 0.324])
      part(this.star, 'ball', this.sunMaterial, [0, 0, 0.112 * side], [0.338, 0.338, 0.125])
    }
    wash(b, 0, origin, 17, 0x52dcf3, 0.36)
    glow(b, 0, 2.35, origin, 5.4, 0xffb146, 0.76)
    for (const { c, s } of directions) {
      const x = c * 3.684,
        z = origin + s * 3.684
      b.post(carbon, x, 0.157, z, 0.113, 0.049, shine)
      b.post(0x89ffff, x, 0.188, z, 0.085, 0.019, ink)
      b.post(brass, x, 0.238, z, 0.058, 0.103, shine)
      b.post(carbon, x, 0.295, z, 0.031, 0.014, shine)
      glow(b, x, 0.272, z, 1.95, 0x41dafc, 0.93)
    }
    s.circle(0, origin, 4.43, 1.58, '星泉')
    s.circle(0, origin, 1.65, 4.06, '星盘')
    const n = nozzles * length
    this.jetsBody = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6, 1, true), this.splash, n)
    this.drops = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshBasicMaterial({ color: 0xf1ffff, transparent: true, opacity: 0.8, depthWrite: false }),
      n,
    )
    this.jetsBody.frustumCulled = this.drops.frustumCulled = false
    this.jets.add(this.jetsBody, this.drops)
    this.jets.visible = false
  }
  update(t: number, dt: number, sky: Weather, range: number, audio: AudioBus) {
    this.flow = mix(this.flow, this.on ? 1 : 0, 1 - Math.exp(-dt * 6.94))
    this.inner.rotation.y = 0.36 * Math.sin(t * 0.758) + t * 0.23
    this.sphere.rotation.y = 0.55 * Math.sin(t * 0.457) + t * 0.24
    this.star.rotation.y = -this.sphere.rotation.y - this.inner.rotation.y + t * 0.54
    this.star.rotation.z = Math.sin(t * 1.6) * 0.079 + 0.53 * Math.sin(this.age * 1.738) * this.flow
    this.lens.scale.setScalar(1 + Math.sin(t * 2.4) * 0.087)
    this.sunMaterial.emissiveIntensity = 0.23 + 0.52 * sky.level + this.flow * 0.19
    this.brassMaterial.metalness = 0.49 - sky.level * 0.22
    this.splash.color.set(0xc6f4fe).lerp(new T.Color(0x4fd3ff), sky.level)
    if (this.on) {
      const index = Math.floor(this.age / beat)
      if (index !== this.note && index < notes.length * 2) {
        const key = notes[index % notes.length]
        const volume = 0.085 * clamp(1 - range / 29, 0, 1)
        if (key >= 0 && volume > 0.001) {
          audio.tone(key, 1.66, 0, volume, true)
          if (index % 4 === 0) audio.tone(Math.max(0, key - 4), 1.06, 0.013, volume * 0.55)
        }
      }
      this.note = index
      this.age += dt
    } else if (this.flow < 0.02) {
      this.age = 0
      this.note = -1
    }
    this.jets.visible = this.flow > 0.016 && range < 155
    if (!this.jets.visible) return
    const m = new T.Matrix4(),
      q = new T.Quaternion(),
      p = v(),
      d = v(),
      from = v(),
      to = v(),
      dim = v()
    const tempo = this.age / beat
    for (let j = 0; j < nozzles; j++) {
      const { c, s } = directions[j]
      const amp =
        0.82 +
        0.46 * (1 + Math.sin(tempo * 0.785 - j * 0.93)) +
        1.26 * (j % 2) +
        0.44 * Math.pow(Math.cos(tempo * Math.PI), 6)
      const h = amp * this.flow
      // Constant gravity sets the travel time. Horizontal velocity is constant for a given jet.
      const D = 2.602 * this.flow
      const flight = Math.sqrt(Math.max(0.08, (8 * h) / 9.81))
      const sample = (f: number, out: T.Vector3) => {
        const r = 3.684 - f * D
        return out.set(r * c, mix(0.303, 0.127, f) + 4 * f * (1 - f) * h, r * s)
      }
      sample(0, from)
      for (let i = 0; i < length; i++) {
        const at = j * length + i,
          f = (i + 1) / length
        sample(f, to)
        d.subVectors(to, from)
        const l = d.length()
        q.setFromUnitVectors(up, d.normalize())
        p.copy(from).lerp(to, 0.5)
        const thick = 0.028 * (1.28 - 0.57 * f) * this.flow * (1 + 0.19 * Math.sin(i + j - t * 31))
        m.compose(p, q, dim.set(thick, l * 1.21, thick))
        this.jetsBody.setMatrixAt(at, m)
        from.copy(to)
        const k = (i / length + t / flight + j * 0.41) % 1
        sample(k, p)
        const jitter = (0.024 + 0.102 * k) * this.flow
        p.x += Math.sin(72 * at) * jitter
        p.z += Math.sin(17 * at) * jitter
        p.y += jitter * Math.cos(18 * at)
        const r = (0.008 + 0.011 * Math.abs(Math.cos(at * 5.8))) * this.flow
        m.makeScale(r, r * (1 + 2 * Math.abs(2 * k - 1)), r).setPosition(p)
        this.drops.setMatrixAt(at, m)
      }
    }
    this.drops.instanceMatrix.needsUpdate = this.jetsBody.instanceMatrix.needsUpdate = true
  }
}
