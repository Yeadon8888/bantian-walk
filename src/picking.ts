import * as T from 'three'
import { type Point } from './geo'
import type { World } from './world'
import type { Spot } from './places'
import { v } from './kit'
import { dist } from './space'

// Centre and radius of affordances in the same local frame as the models.
const handles: Record<string, [number, number, number, number]> = {
  arcade: [0, 14.86, 0, 5.3],
  court: [65, 2.13, 115, 2.02],
  plaza: [0, 2.13, 74, 2.28],
  work: [-59.1, 2.5, 36.4, 3.63],
  deck: [59.1, 2.5, 36.4, 3.63],
  music: [-79, 2.2, 110, 3.54],
  tea: [-197, 1.82, 117.6, 2.69],
  bench: [9.6, 0.59, 139, 1.18],
  race: [-7.8, 2.12, 154, 1.49],
  rail: [-133.4, 2.23, 113.46, 3.11],
  lift: [0, 2, -8.04, 2.13],
  screen: [-5, 1.32, -4.52, 1.96],
  print: [5, 1.21, -4.44, 1.37],
  light: [6.6, 1.1, 1.8, 1.99],
  piano: [0, 1.21, -5.74, 2.22],
  photo: [0, 1.36, -8.87, 0.94],
  lobbyExit: [0, 1.45, 9.6, 2.15],
  studioExit: [0, 1.61, 8.87, 2.08],
  musicExit: [0, 1.45, 9.31, 2.06],
  deckExit: [0, 1.54, 9.62, 2.14],
}
function rayFrom(w: World, x: number, y: number) {
  const u = (x / innerWidth) * 2 - 1,
    v = 1 - (y / innerHeight) * 2
  const r = new T.Raycaster()
  r.setFromCamera(new T.Vector2(u, v), w.camera)
  return r.ray
}
function hit(w: World, x: number, y: number) {
  if (w.fly || w.raceIndex >= 0 || w.isPaused || w.seated) return
  const ray = rayFrom(w, x, y)
  const toWorld = (x: number, h: number, z: number) => (w.room ? w.room.position(x, h, z) : v(x, h, z))
  let first = 32,
    found: Spot | undefined
  for (const place of w.stops) {
    let obj = handles[place.id]
    if (place.photo) obj = [place.photo.marker[0], 1.58, place.photo.marker[1], 0.94]
    if ((place.id === 'lake' || place.id === 'dub2') && w.street.ducks.length) {
      let nearest = Infinity
      for (const duck of w.street.ducks) {
        const p = duck.position
        const distance = ray.distanceSqToPoint(p)
        if (distance < nearest) {
          nearest = distance
          obj = [p.x, p.y + 0.25, p.z, 1.28]
        }
      }
    }
    if (place.id === 'cat' && w.street.cat) {
      const [cx, cz] = w.street.cat.current
      obj = [cx, 0.52, cz, 0.772]
    }
    if (!obj) continue
    const [x0, y0, z0, r] = obj
    const center = toWorld(x0, y0, z0)
    const distance = ray.origin.distanceTo(center)
    const threshold = r + Math.min(distance * 0.025, 0.362)
    if (distance > first || ray.distanceSqToPoint(center) > threshold * threshold || distance < 0.27)
      continue
    // Check line of sight up to the object, including thin oblique obstacles.
    const t0 = ray.direction.dot(center.clone().sub(ray.origin))
    if (t0 < 0) continue
    const len = dist(w.pos, [x0, z0])
    let blocked = false
    for (let j = 0.42; j < len - r - 0.8; j += 0.39) {
      const a = j / len
      if (w.activeSpace.hit(w.pos[0] + (x0 - w.pos[0]) * a, w.pos[1] + (z0 - w.pos[1]) * a, 0.04, 1.44)) {
        blocked = true
        break
      }
    }
    if (blocked && place !== w.near) continue
    found = place
    first = distance
  }
  return found
}
/** A second tap on unobstructed ground gives trackpad and phone players a short walk. */
function destination(w: World, x: number, y: number): Point | undefined {
  const ray = rayFrom(w, x, y)
  const base = w.room?.info.y || 0
  if (ray.direction.y > -0.027) return
  const p = ray.at((base + 0.064 - ray.origin.y) / ray.direction.y, v())
  if (w.room) w.room.g.worldToLocal(p)
  const len = dist(w.pos, [p.x, p.z])
  if (len < 0.82 || len > 72 || w.activeSpace.hit(p.x, p.z, 0.52)) return
  return [p.x, p.z]
}
export function bindPicking(w: World, interact: (place: Spot) => void) {
  let previous: Point = [-999, -999],
    last = -1000
  w.input.onTap = (x, y) => {
    if (w.fly || w.raceIndex >= 0 || w.isPaused || w.seated) return
    const target = hit(w, x, y)
    if (target) {
      if (w.near === target) interact(target)
      else w.routeTo(target)
      last = -1000
      return
    }
    const now = performance.now()
    if (now - last < 340 && dist([x, y], previous) < 24) {
      const point = destination(w, x, y)
      if (point)
        w.routeTo({
          id: 'walkTo',
          at: point,
          action: '',
          tip: '',
          icon: 'pin',
          name: '自选落点',
          zone: w.zone,
        })
      last = -1000
    } else {
      previous = [x, y]
      last = now
    }
  }
  w.canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || w.isPaused) return
    const over = !event.buttons && hit(w, event.clientX, event.clientY)
    const next = over ? 'pointer' : ''
    if (w.canvas.style.cursor !== next) w.canvas.style.cursor = next
  })
}
