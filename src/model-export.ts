import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { Doll, suits, type Pose } from './doll'
import { clamp } from './space'
import { tau } from './kit'

type Motion = { name: string; seconds: number; pose?: Pose; pace?: number; cycles?: number }
const motions: Motion[] = [
  { name: 'Idle', seconds: 3.75 },
  { name: 'Walk', seconds: (4 * Math.PI) / 10.24, pace: 4, cycles: 2 },
  { name: 'Run', seconds: (6 * Math.PI) / 15.48, pace: 8, cycles: 3 },
  { name: 'Wave', seconds: (tau * 3) / 9, pose: 'wave' },
  { name: 'Dance', seconds: (tau * 4) / 7.9, pose: 'dance' },
  { name: 'Jump', seconds: (2 * 4.67) / 11.9 },
  { name: 'Sit', seconds: 3.75, pose: 'sit' },
  { name: 'Fly', seconds: (tau * 4) / 9, pose: 'fly' },
]
function savePose(o: T.Object3D) {
  return { position: o.position.clone(), quaternion: o.quaternion.clone(), scale: o.scale.clone() }
}
type Saved = ReturnType<typeof savePose>
const props = ['position', 'quaternion', 'scale'] as const

/** Use the game's rigid joints, including the eyelids and the little sprout.
 * Blend the two ends of each periodic secondary motion to avoid a seam.
 * UUID targets keep the left/right labels unambiguous for GLTFExporter.
 */
function sample(d: Doll, { name, seconds, pose = 'normal', pace = 0, cycles = 0 }: Motion) {
  const joints = [d.rig, d.torso, d.head, d.bag, d.sprout, ...d.arms, ...d.feet, ...d.eyes, ...d.ears]
  const base = joints.map(savePose)
  const count = Math.ceil(seconds * 30)
  const times = Array.from({ length: count + 1 }, (_, k) => (k * seconds) / count)
  const sampleAt = (t: number, jumpTime = t): Saved[] => {
    d.phase = (t / seconds) * cycles * tau
    d.running = pace ? 1 : 0
    const h0 = Math.max(0, 4.67 * jumpTime - 5.95 * jumpTime * jumpTime)
    const jump = name === 'Jump' && h0 > 0.0001 ? h0 : 0
    d.pose(t + 3.75, pace, pose, jump, 0)
    if (pose === 'fly') d.rig.position.y = 0.82 + 0.105 * Math.cos((t / seconds) * tau)
    return joints.map(savePose)
  }
  const frames = times.map((time) => {
    const a = sampleAt(time)
    const q = clamp((time / seconds - 0.66) / 0.34, 0, 1)
    if (q > 0) {
      const b = sampleAt(time - seconds, time)
      const k = q * q * (3 - 2 * q)
      for (let i = 0; i < a.length; i++) {
        a[i].quaternion.slerp(b[i].quaternion, k)
        a[i].position.lerp(b[i].position, k)
        a[i].scale.lerp(b[i].scale, k)
      }
    }
    return a
  })
  frames[count] = frames[0]
  const tracks: T.KeyframeTrack[] = []
  joints.forEach((node, i) => {
    const rest = base[i]
    for (const property of props) {
      const target = node.uuid + '.' + property
      const values = frames.flatMap((f) => f[i][property].toArray())
      const ref = rest[property].toArray()
      if (!values.some((v, j) => Math.abs(v - ref[j % ref.length]) > 0.000001)) continue
      if (property === 'quaternion') tracks.push(new T.QuaternionKeyframeTrack(target, times, values))
      else tracks.push(new T.VectorKeyframeTrack(target, times, values))
    }
    node.position.copy(rest.position)
    node.quaternion.copy(rest.quaternion)
    node.scale.copy(rest.scale)
  })
  return new T.AnimationClip(name, seconds, tracks)
}

export async function exportDoll(suit: number) {
  const player = new Doll(new T.Group(), suit)
  const animations = motions.map((motion) => sample(player, motion))
  player.shade.visible = false
  player.scooter.visible = false
  player.root.userData = {
    name: '团团',
    outfit: suits[suit].name,
    units: 'metres',
    forward: '+Z',
    up: '+Y',
    rig: 'segmented',
  }
  const result = await new GLTFExporter().parseAsync(player.root, {
    onlyVisible: true,
    animations,
    binary: true,
  })
  if (!(result instanceof ArrayBuffer)) throw new Error('GLB 文件没有生成')
  return new Blob([result], { type: 'model/gltf-binary' })
}
