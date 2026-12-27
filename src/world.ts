import { portraitCamera, type Snap } from './portrait'
import { inDeck, deckLevel } from './shore'
import * as T from 'three'
import { type District, type Point, frame } from './geo'
import { districtView } from './framing'
import { photoStops } from './photowalk'
import { Batch, group, v, part, paint } from './kit'
import { buildLights } from './lighting'
import type { Relief } from './relief'
import { Weather } from './sky'
import { arcade } from './arcade'
import { Court } from './court'
import { Room } from './rooms'
import { roomInfo, type RoomName } from './rooms-layout'
import { sideBlocks } from './district'
import { portalBarriers } from './portico'
import { readyMaps } from './materials'
import { Walkers } from './walkers'
import { Traffic } from './traffic'
import { Street } from './street'
import {
  places,
  findPlace,
  featured,
  goalRadius,
  views,
  portraitViews,
  flights,
  pitches,
  arrival,
  directions,
  sceneNames,
  race,
  type Spot,
  type View,
  type City,
  type Zone,
} from './places'
import { plan } from './nav'
import { gardens } from './garden'
import { Doll, type Pose } from './doll'
import { ground } from './ground'
import { architecture } from './architecture'
import { makeSpace, dist, clamp, angleDiff, Space } from './space'
import { Inputs } from './input'
import { Atlas } from './atlas'
import { AudioBus } from './soundtrack'
import { load, save } from './localdata'

const params = new URLSearchParams(location.search)
const presets = ['day', 'sunset', 'night']
const defaultRecord = () => ({
  seen: [] as string[],
  badges: [] as string[],
  stars: [] as number[],
  best: 0,
  theme: 0,
  printed: false,
})
type RecordData = ReturnType<typeof defaultRecord>
export const clockNames = ['白昼', '日落', '夜色']
const noMove = { x: 0, z: 0, up: 0, turn: 0, tilt: 0, boost: false, dx: 0, dy: 0, zoom: 0 }
const yawBetween = (p: Point, q: Point) => Math.atan2(q[0] - p[0], p[1] - q[1])
export class World {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(65, innerWidth / innerHeight, 0.165, 4560)
  district = group(this.scene)
  sky: Weather
  ports
  street: Street
  traffic?: Traffic
  walkers?: Walkers
  garden
  pool
  court?: Court
  outdoor: Space
  localSpots: Spot[] = []
  rooms: Partial<Record<RoomName, Room>> = {}
  room?: Room
  activeSpace: Space
  atlas: Atlas
  atlases: Partial<Record<Zone, Atlas>> = {}
  input: Inputs
  audio = new AudioBus()
  dolls: Doll[] = []
  suit = 0
  avatar = false
  ride = false
  fly = false
  overview = false
  lookout?: Spot
  private snapFacing = false
  seated = false
  free = false
  seatBefore?: Point
  sitAngle = 0
  quality = 1
  ratio = 1
  pitch = 0.095
  yaw = 0
  gaze = 0
  fov = 64
  zoom = 3.59
  pos: Point = [0, 0]
  y = 1.71
  speed = 0
  air = 0
  jumpV = 0
  step = 0
  lit = true
  pose: Pose = 'normal'
  poseTill = 0
  nav: Point[] = []
  next?: Spot
  visited: RecordData
  t = 0
  near?: Spot
  name = ''
  encounter?: Spot
  raceIndex = -1
  raceTime = 0
  gate: T.Group
  interrupt = false
  performanceHint = 1
  boostUntil = 0
  rainLights?: { value: number }
  warmup = 0
  lastFrame = 0
  lastShadows = -100
  lastCenter = v(-1e6, -1e6, -1e6)
  quiet = 0
  changed = true
  isPaused = false
  timeHint = 0
  draw = () => {}
  message: (text: string, duration?: number) => void = () => {}
  action: (s: Spot) => void = () => {}
  constructor(
    public canvas: HTMLCanvasElement,
    public city: City,
    public data: District,
    public override = false,
    relief?: Relief,
  ) {
    const bt = city === 'bantian'
    this.visited = load<RecordData>('game.' + city, defaultRecord())
    const old = this.visited
    if (
      ![old.seen, old.badges, old.stars].every(Array.isArray) ||
      !Number.isInteger(old.theme) ||
      old.theme < 0 ||
      old.theme > 2
    )
      this.visited = defaultRecord()
    this.suit = clamp(Math.round(Number(load('suit', 0))) || 0, 0, 3)
    this.audio.on = load('audio', true)
    this.input = new Inputs(canvas)
    this.input.sensitivity = clamp(+load('sensitivity', 1) || 1, 0.42, 2)
    this.quality = clamp(Math.round(+load('quality', 1)), 0, 2)
    const r = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    }))
    const sky = (this.sky = new Weather(this.scene, r, city === 'dubai', relief))
    sky.sun.shadow.mapSize.setScalar([1024, 2048, 3072][this.quality])
    sky.set(
      presets.includes(params.get('time') || '')
        ? presets.indexOf(params.get('time')!)
        : clamp(+load('time', 0), 0, 2),
      true,
    )
    const b = new Batch(this.district)
    this.activeSpace = this.outdoor = makeSpace(data, bt)
    this.ports = architecture(this.district, b, data, bt, sky, this.outdoor)
    if (bt) {
      portalBarriers(this.outdoor)
      sideBlocks(this.outdoor)
    }
    const { roadList, pool } = ground(this.district, b, data, bt, sky)
    this.pool = pool
    this.garden = gardens(this.district, b, this.outdoor, data, bt, roadList, city === 'custom')
    this.street = new Street(this.district, b, this.outdoor, data, city, this.garden)
    if (bt) {
      this.rainLights = arcade(b, sky, this.garden)
      this.court = new Court(this.district, b)
      this.traffic = new Traffic(data, this.district, sky)
      this.walkers = new Walkers(this.outdoor, this.district, sky)
    }
    if (city === 'custom') {
      this.localSpots = photoStops(data, this.outdoor, this.garden.onRoad)
      this.street.boards(b, this.localSpots)
      const keep = (id: string) => this.localSpots.some((s) => s.id === id)
      this.visited.seen = this.visited.seen.filter(keep)
      this.visited.badges = this.visited.badges.filter(keep)
    }
    buildLights(b, sky)
    b.flush()
    this.gate = group(this.district)
    this.gate.visible = false
    part(
      this.gate,
      new T.TorusGeometry(2.611, 0.109, 8, 64),
      paint(0xffcb56, -1),
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
      false,
    )
    part(
      this.gate,
      new T.TorusGeometry(2.33, 0.032, 6, 64),
      paint(0xfffaf3, -1),
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
      false,
    )
    this.atlas = this.atlases.outside = new Atlas(data, this.city, 'outside', this.activeSpace)
    this.setAvatar(false)
    this.resize()
  }
  get zone(): Zone {
    return this.room?.name || 'outside'
  }
  get record() {
    return this.visited
  }
  get districtStops() {
    return this.city === 'custom' ? this.localSpots : featured(this.city)
  }
  get points() {
    return this.room ? featured(this.city, this.zone) : this.districtStops
  }
  get stops() {
    return this.city === 'custom' ? this.localSpots : places(this.city, this.zone)
  }
  get total() {
    return this.districtStops.length
  }
  get count() {
    return this.districtStops.filter((o) => this.record.seen.includes(o.id)).length
  }
  get groundHeight() {
    if (this.room) return 0.046
    const [x, z] = this.pos
    if (this.city === 'bantian' && inDeck(x, z)) return deckLevel + 0.007
    if (this.city === 'bantian' && ((x - 65) / 21.86) ** 2 + ((z - 115) / 11.87) ** 2 < 1) return 0.165
    return 0.081
  }
  get geoPoint() {
    const p = this.room ? findPlace(this.room.info.exit).at : this.pos
    return frame(this.data.origin).unproject(p)
  }
  get doll() {
    return (this.dolls[this.suit] ??= new Doll(this.scene, this.suit))
  }
  get saved() {
    return this.visited
  }
  resize = () => {
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight)
    const limit = [0.85, 1.42, 2][this.quality]
    this.ratio =
      Math.min(limit, devicePixelRatio, Math.sqrt([1100000, 2720000, 4600000][this.quality] / (w * h))) *
      this.performanceHint
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(w, h, false)
    const aspectChanged = this.camera.aspect !== w / h
    this.camera.aspect = w / h
    if (aspectChanged && this.overview && this.city === 'custom') this.customView(this.lookout)
    this.camera.updateProjectionMatrix()
    this.changed = true
  }
  persist() {
    save('game.' + this.city, this.visited)
  }
  mark(id: string, badge = false) {
    const key = badge ? 'badges' : 'seen'
    const list = this.visited[key]
    if (list.includes(id)) return false
    list.push(id)
    this.persist()
    if (badge) this.audio.success()
    return true
  }
  setQuality(i: number) {
    this.quality = clamp(i, 0, 2)
    this.performanceHint = 1
    this.sky.sun.shadow.mapSize.setScalar([1024, 2048, 3072][i])
    this.sky.sun.shadow.map?.dispose()
    this.sky.sun.shadow.map = null
    this.resize()
    save('quality', i)
  }
  setTime(mode: number, instant = false) {
    this.sky.set(mode, instant)
    this.changed = true
    save('time', mode)
  }
  setAvatar(on: boolean, suit = this.suit) {
    this.avatar = on
    this.suit = suit
    this.dolls.forEach((a) => (a.root.visible = false))
    if (on) {
      this.doll.root.visible = true
      this.doll.root.rotation.y = Math.PI - this.yaw + (this.room?.info.angle || 0)
      if (!this.fly && !this.seated) this.pitch = -0.14
      if (this.near?.id === 'cat' && !this.street.cat?.follow) {
        this.yaw = -0.389
        this.pitch = -0.17
      }
      save('suit', this.suit)
    } else {
      if (!this.fly) this.pitch = 0.064
      if (this.near?.id === 'cat' && !this.street.cat?.follow) {
        this.yaw = 0
        this.pitch = -0.443
      }
      this.ride = false
      if (this.raceIndex >= 0) this.stopRace()
    }
    if (this.seated) {
      this.yaw = on ? Math.PI / 2 - 0.381 : this.sitAngle
      this.pitch = on ? -0.09 : 0
    }
    if (this.street.course) this.street.course.visible = on
    this.street.tokens.forEach((token, i) => (token.visible = on && !this.visited.stars.includes(i)))
    this.changed = true
  }
  setPose(pose: Pose, time = 2.2) {
    this.snapFacing = false
    this.pose = pose
    this.poseTill = this.t + time
    if (pose === 'wave' || pose === 'dance' || pose === 'cheer')
      this.doll.root.rotation.y = -this.yaw + (this.room?.info.angle || 0)
  }
  signIn() {
    const ref = params.get('spot') || ''
    const dest = featured(this.city).find((o) => o.id === ref)
    if (dest) this.takeView(dest)
    else if (this.city === 'bantian' && innerWidth / innerHeight < 0.82 && params.get('avatar') !== '1')
      this.takeView(findPlace('vista'))
    else if (this.city === 'bantian') {
      this.view(this.camera.aspect < 0.82 ? portraitViews.cat : views.cat)
      this.mark('cat')
    } else if (this.city === 'dubai') this.takeView(findPlace('dub1'))
    else {
      this.customView()
    }
    if (params.get('avatar') === '1') {
      if (this.overview) this.toggleFly(false)
      this.setAvatar(true)
    }
  }
  customView(place?: Spot) {
    this.view(districtView(this.data, this.outdoor, this.camera.aspect, place?.photo?.way), true, place)
  }
  async start() {
    await readyMaps()
    this.signIn()
    this.tick(0, true)
    this.drawFrame(true)
    this.timeHint = performance.now()
  }
  setRoom(zone: Zone) {
    if (this.room) this.room.g.visible = false
    this.room =
      zone === 'outside' ? undefined : (this.rooms[zone] ??= new Room(zone, this.scene, this.sky))
    if (this.room) this.room.g.visible = true
    this.district.visible = zone === 'outside' || zone === 'studio' || zone === 'deck'
    this.sky.indoors = zone !== 'outside' && zone !== 'deck'
    this.activeSpace = this.room?.layout || this.outdoor
    this.atlas = this.atlases[zone] ??= new Atlas(this.data, this.city, zone, this.activeSpace)
    this.renderer.shadowMap.needsUpdate = true
    this.changed = true
  }
  resetMotion() {
    this.input.reset()
    this.snapFacing = true
    this.next = undefined
    this.nav = []
    this.stand()
    this.fly = this.ride = this.overview = false
    this.lookout = undefined
    this.air = this.jumpV = this.speed = 0
    this.poseTill = 0
    this.stopRace()
    this.y = 1.73
    this.fov = 66
    this.changed = true
    this.near = undefined
    this.interrupt = false
  }
  enter(zone: RoomName) {
    this.resetMotion()
    this.setRoom(zone)
    const info = roomInfo[zone]
    this.pos = [...info.start]
    this.yaw = zone === 'deck' ? 1.75 : 0
    this.pitch = this.avatar
      ? -0.09
      : zone === 'lobby'
        ? 0.23
        : zone === 'concert'
          ? 0.069
          : zone === 'deck'
            ? -0.222
            : -0.078
    this.fov = zone === 'lobby' ? 76 : 70
    this.checkPOI()
  }
  leave() {
    if (!this.room) return
    const id = this.room.info.exit
    this.setRoom('outside')
    this.arrive(findPlace(id))
    this.yaw += Math.PI
    this.pitch = this.avatar ? -0.146 : 0.07
    this.fov = 67
  }
  view(vals: View, aerial = false, lookout?: Spot) {
    this.resetMotion()
    const [x, y, z, u, h, w, fov] = vals
    this.pos = aerial ? [x, z] : this.activeSpace.safe([x, z], 0.54)
    this.y = y
    this.yaw = Math.atan2(u - x, z - w)
    this.pitch = Math.atan2(h - y, Math.hypot(x - u, z - w))
    this.fov = fov
    this.fly = aerial
    this.overview = aerial
    this.lookout = lookout
    if (this.avatar && !aerial) this.pitch = -0.137
    this.checkPOI()
  }
  takeView(o: Spot) {
    if (this.zone !== (o.zone || 'outside')) this.setRoom(o.zone || 'outside')
    if (o.photo) this.customView(o)
    else if (flights[o.id]) this.view(flights[o.id], true)
    else if (views[o.id]) {
      const frame = (this.camera.aspect < 0.82 && portraitViews[o.id]) || views[o.id]
      this.view(frame, frame[1] > 4, o)
    } else this.arrive(o)
    if (!o.zone) this.mark(o.id)
    this.encounter = o
  }
  arrive(o: Spot) {
    this.resetMotion()
    if (this.zone !== (o.zone || 'outside')) this.setRoom(o.zone || 'outside')
    this.pos = this.activeSpace.safe(arrival[o.id] || o.at, 0.64)
    this.yaw = o.angle ?? directions[o.id] ?? 0
    this.pitch = this.avatar ? -0.124 : (o.photo?.pitch ?? pitches[o.id] ?? 0.071)
    if (o.id === 'cat') {
      if (this.avatar) {
        this.yaw = -0.389
        this.pitch = -0.17
      }
      if (this.street.cat) {
        this.street.cat.follow = false
        this.street.cat.current = [...o.at]
        this.street.cat.trail = []
      }
    }
    if (o.id === 'music' || o.id === 'work' || o.id === 'deck') this.fov = 74
    this.encounter = o
    this.checkPOI()
  }
  stand() {
    if (this.seated && this.seatBefore) this.pos = this.seatBefore
    this.seated = false
    this.seatBefore = undefined
  }
  sit() {
    if (this.seated) {
      this.stand()
      return
    }
    this.ride = false
    this.seated = true
    this.seatBefore = this.pos
    this.pos = [9.41, 139]
    this.sitAngle = -Math.PI / 2
    this.yaw = this.avatar ? Math.PI / 2 - 0.381 : this.sitAngle
    this.pitch = this.avatar ? -0.09 : 0
  }
  jump() {
    if (this.fly || this.seated || this.air > 0.001 || this.jumpV > 0) return
    this.jumpV = 4.67
    this.changed = true
  }
  toggleFly(fly: boolean) {
    if (this.room) return
    if (this.fly === fly) return
    if (fly) {
      this.resetMotion()
      this.y = Math.max(this.y, 8.7)
      this.fly = true
      this.pitch = -0.25
      this.fov = 64
    } else if (this.overview) {
      if (this.lookout) this.arrive(this.lookout)
      else if (this.city === 'custom') {
        const [u, r] = this.outdoor.safe([0, 0], 0.8, 540)
        this.view([u, 1.7, r, u, 4, r - 20, 70])
      } else this.view(this.city === 'dubai' ? views.dub1 : views.cat)
    } else {
      const p = this.activeSpace.safe(this.pos, 0.74, 450)
      this.resetMotion()
      this.pos = p
      this.pitch = this.avatar ? -0.148 : 0.077
    }
    this.checkPOI()
  }
  routeTo(o: Spot) {
    if (this.fly) this.toggleFly(false)
    this.resetMotion()
    const p = this.activeSpace.safe(
      o.id === 'cat' && this.street.cat?.follow ? this.street.cat.current : arrival[o.id] || o.at,
      0.67,
    )
    const route = plan(this.activeSpace, this.pos, p, this.room ? 0.71 : 2)
    if (!route.length) {
      this.message('暂时找不到步行路线，可在地图中直接到达。')
      return
    }
    this.nav = route
    this.next = o
    this.pitch = this.avatar ? -0.17 : -0.014
  }
  startRace() {
    this.arrive(findPlace('race'))
    this.setAvatar(true)
    this.ride = true
    this.raceIndex = 0
    this.raceTime = this.t
    this.pitch = -0.125
    this.fov = 74
    this.setGate()
  }
  setGate() {
    const p = race[this.raceIndex],
      prev = this.raceIndex ? race[this.raceIndex - 1] : findPlace('race').at
    this.gate.visible = true
    this.gate.position.set(p[0], 0.097, p[1])
    this.gate.rotation.y = -yawBetween(prev, p)
    this.yaw = yawBetween(this.pos, p)
    this.audio.tone(8, 0.31)
  }
  stopRace() {
    if (this.raceIndex >= 0) this.ride = false
    this.raceIndex = -1
    this.gate.visible = false
  }
  checkPOI() {
    let best = Infinity,
      near: Spot | undefined,
      companion: Spot | undefined
    let place = this.room
      ? sceneNames[this.zone]
      : this.city === 'dubai'
        ? '市中心'
        : this.city === 'custom'
          ? '自选街区'
          : '星河街区'
    let label = Infinity
    if (this.seated) {
      this.near = findPlace('bench')
      this.name = '花园长椅'
      return
    }
    for (const o of this.stops) {
      let p = o.at
      if (o.id === 'cat' && this.street.cat) p = this.street.cat.current
      const d = dist(this.pos, p)
      if (o.id === 'cat' && this.street.cat?.follow && d < goalRadius(o)) companion = o
      else if (d < best && d < goalRadius(o)) {
        near = o
        best = d
      }
      if (o.zone) continue
      if (d < Math.min(6, goalRadius(o) + 0.6) && (!this.fly || this.y < 19)) this.mark(o.id)
      if (
        d < label &&
        d < (o.id === 'bench' || o.id === 'race' ? goalRadius(o) : Math.max(22, this.y * 0.381)) &&
        !(o.id === 'cat' && this.street.cat?.follow)
      ) {
        label = d
        place = o.name
        this.encounter = o
      }
    }
    if (this.lookout) {
      place = this.lookout.name
    } else if (this.overview && this.city !== 'custom') {
      place = this.city === 'dubai' ? '哈利法塔' : '双塔全景'
      this.mark(this.city === 'dubai' ? 'dub1' : 'vista')
    }
    if (this.overview && this.city === 'custom' && !this.lookout) place = '自选街区'
    if (this.fly && !this.overview && this.y > 130)
      place = this.city === 'bantian' ? '星河双子塔' : this.city === 'dubai' ? '迪拜市中心' : '自选街区'
    if (place === '星河街区' && Math.hypot((this.pos[0] - 65) / 42, (this.pos[1] - 115) / 26) < 1.2)
      place = '木棉水庭'
    if (place === '星河街区' && this.pos[1] > 86 && this.pos[1] < 213 && Math.abs(this.pos[0]) < 26) {
      place = '棕榈大道'
      this.encounter = findPlace('cat')
    }
    if (this.raceIndex >= 0) place = '滑板计时赛'
    this.name = place
    this.near = this.fly || this.raceIndex >= 0 || this.next ? undefined : (near ?? companion)
  }

  tick(dt: number, force = false) {
    this.t += dt
    const input = this.isPaused ? noMove : this.input.read()
    const walking = !!(input.x || input.z || (this.fly && input.up))
    if (walking || input.dx || input.dy || input.turn || input.tilt) {
      this.changed = true
      this.overview = false
      this.lookout = undefined
    }
    if (input.zoom) this.changed = true
    if (walking && this.seated) this.stand()
    if (walking && this.next) {
      this.nav = []
      this.next = undefined
    }
    this.yaw += input.dx + input.turn * dt * 1.72
    this.pitch = clamp(
      this.pitch + input.dy + input.tilt * dt * 1.354,
      this.avatar ? -1.19 : -1.458,
      this.avatar ? 1.11 : 1.475,
    )
    if (this.avatar) this.zoom = clamp(this.zoom + input.zoom * 0.061, 2.91, 7.8)
    else this.fov = clamp(this.fov + input.zoom, 36, 89)
    const before = this.pos
    let dx = 0,
      dz = 0
    if (this.nav.length && !this.isPaused) {
      this.lookout = undefined
      const goal = this.nav[0]
      const d = dist(this.pos, goal)
      const heading = yawBetween(this.pos, goal)
      this.yaw += angleDiff(this.yaw, heading) * (1 - Math.exp(-dt * 7.4))
      const pace = this.room ? 3.7 : this.ride ? 15 : 9.7
      const f = Math.min(1, (dt * pace) / Math.max(0.001, d))
      dx = (goal[0] - this.pos[0]) * f
      dz = (goal[1] - this.pos[1]) * f
      this.changed = true
    } else if (walking) {
      const top = this.room
        ? 5.4
        : this.ride
          ? 16.85
          : this.fly
            ? 24 + Math.min(84, this.y * 0.31)
            : this.boostUntil > this.t
              ? 13.4
              : 8.9
      const pace =
        (input.boost ? top : top * (this.room ? 0.504 : this.fly ? 0.51 : this.ride ? 0.775 : 0.44)) * dt
      dx = (Math.sin(this.yaw) * input.z + Math.cos(this.yaw) * input.x) * pace
      dz = (-Math.cos(this.yaw) * input.z + Math.sin(this.yaw) * input.x) * pace
      if (this.fly) {
        const y = clamp(this.y + pace * input.up, 1.57, this.city === 'dubai' ? 1034 : 622)
        if (!this.activeSpace.hit(...this.pos, 0.38, y - 0.4)) this.y = y
      }
    }
    if (dx || dz)
      this.pos = this.activeSpace.move(
        this.pos,
        dx,
        dz,
        this.fly ? 0.35 : 0.46,
        this.fly ? this.y - 0.38 : 0,
      )
    this.speed = dt ? dist(before, this.pos) / dt : 0
    if (this.speed > 0.07) {
      this.step += this.speed * dt * 2.22
      this.poseTill = 0
    }
    if (this.nav.length && this.next && !this.isPaused) {
      if (dist(this.pos, this.nav[0]) < 0.069) {
        this.nav.shift()
        if (!this.nav.length) {
          const stop = this.next
          this.next = undefined
          if (stop.id !== 'walkTo') {
            this.yaw =
              stop.id === 'cat' && this.avatar ? -0.389 : (stop.angle ?? directions[stop.id] ?? 0)
            this.snapFacing = true
          }
          if (stop.id !== 'walkTo')
            this.pitch = this.avatar ? -0.17 : (stop.photo?.pitch ?? pitches[stop.id] ?? 0.071)
          this.message('已到达 · ' + stop.name, 1900)
          this.audio.tone(9)
        }
      } else if (dt > 0 && this.speed < 0.05) {
        this.nav = []
        this.next = undefined
        this.message('通道受阻，请从地图重新选择目的地')
      }
    }
    if (this.air > 0 || this.jumpV > 0) {
      this.jumpV -= 11.9 * dt
      this.air = Math.max(0, this.air + this.jumpV * dt)
      if (this.air <= 0) this.jumpV = 0
      this.changed = true
    }
    const t = this.t
    if (this.raceIndex >= 0 && !this.isPaused && dist(this.pos, race[this.raceIndex]) < 2.73) {
      this.raceIndex++
      if (this.raceIndex === race.length) {
        const score = t - this.raceTime
        if (!this.visited.best || score < this.visited.best) this.visited.best = score
        this.persist()
        this.message(
          '完赛 ' + score.toFixed(2) + ' 秒 · 最快 ' + this.visited.best.toFixed(2) + ' 秒',
          5000,
        )
        this.stopRace()
        this.setPose('cheer')
        this.audio.success()
      } else this.setGate()
    }
    if (!this.room && this.avatar && !this.fly) {
      this.street.line.forEach((p, i) => {
        const obj = this.street.tokens[i]
        if (obj.visible && dist(this.pos, p) < 1.39) {
          this.visited.stars.push(i)
          this.persist()
          obj.visible = false
          this.message('收集星光  ' + this.visited.stars.length + ' / ' + this.street.line.length, 1430)
          this.audio.tone(11, 0.53)
        }
      })
    }
    this.checkPOI()
    const [x, z] = this.pos
    const absolute = (x: number, h: number, z: number) =>
      this.room ? this.room.position(x, h, z) : v(x, h, z)
    const base = this.groundHeight
    const cam = this.camera,
      yaw = this.yaw
    let head = this.fly ? this.y : this.seated ? 1.14 : base + 1.624 + this.air
    if (this.room?.name === 'deck') head += 0.018
    const baseAngle = this.room?.info.angle || 0
    let camX = x,
      camZ = z,
      camHeight = head
    const doll = this.dolls[this.suit]
    if (doll) doll.root.visible = this.avatar
    if (this.avatar) {
      const doll = this.doll
      let pose: Pose = this.seated
        ? 'sit'
        : this.ride
          ? 'ride'
          : this.fly
            ? 'fly'
            : t < this.poseTill
              ? this.pose
              : 'normal'
      if (this.snapFacing && !this.seated) {
        doll.root.rotation.y = Math.PI - yaw + baseAngle
      } else if (this.speed > 0.06 || this.ride || this.seated) {
        const targetY =
          Math.PI -
          (this.seated ? this.sitAngle : this.ride || this.fly ? yaw : yawBetween(before, this.pos)) +
          baseAngle
        doll.root.rotation.y += angleDiff(doll.root.rotation.y, targetY) * (1 - Math.exp(-dt * 14))
      } else if (force) doll.root.rotation.y = Math.PI - this.yaw + baseAngle
      doll.root.position.copy(
        absolute(x, this.fly ? this.y - 0.866 : base + (this.seated ? 0.192 : 0), z),
      )
      doll.pose(t, this.speed, pose, this.air, dt)
      let targetHeight = this.fly ? this.y + 0.11 : this.seated ? 1.048 : 1.089 + this.air * 0.68
      const back = Math.min(this.zoom, this.room && this.room.name !== 'deck' ? 4.11 : 8)
      const horizontal = Math.cos(this.pitch) * back
      const yLift = -Math.sin(this.pitch) * back
      let len = 0
      for (let i = 0.12; i < horizontal + 0.145; i += 0.119) {
        const u = x - i * Math.sin(yaw),
          w = z + i * Math.cos(yaw)
        const th = targetHeight + (yLift * i) / horizontal
        if (this.activeSpace.hit(u, w, 0.188, th - 0.08) && !(this.seated && i < 0.88)) break
        len = i
      }
      if (len < 0.97) {
        doll.root.visible = false
      } else {
        camX = x - len * Math.sin(yaw)
        camZ = z + len * Math.cos(yaw)
        camHeight = clamp(
          targetHeight + (yLift * len) / horizontal,
          0.48,
          this.room?.info.h ? this.room.info.h - 0.31 : 1200,
        )
      }
    }
    this.snapFacing = false
    cam.position.copy(absolute(camX, camHeight, camZ))
    cam.rotation.set(this.pitch, -yaw + baseAngle, 0, 'YXZ')
    const ratio = cam.aspect
    cam.fov =
      this.overview && this.city !== 'custom' && ratio < 1
        ? Math.min(93, this.fov + Math.max(0, 1 - ratio) * 24)
        : this.fov
    cam.near = this.avatar
      ? 0.119
      : this.room
        ? 0.108
        : this.fly
          ? this.activeSpace.flightNear(camX, camZ, camHeight, clamp(this.y * 0.047, 0.151, 7))
          : 0.146
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const lightingPoint = this.room
      ? this.room.position(0, 1, 0)
      : this.fly && this.y > 65
        ? v(x + Math.sin(yaw) * this.y * 0.98, 0, z - Math.cos(yaw) * this.y * 0.98)
        : v(x, 0, z)
    this.sky.update(t, dt, cam, lightingPoint)
    if (this.district.visible) {
      this.garden.grove.update(cam.position, this.quality === 0 ? 0.67 : this.quality === 2 ? 1.23 : 0.98)
      this.ports?.update(t)
      this.walkers?.update(t, cam.position)
      this.traffic?.update(dt, cam.position, this.quality, this.room || this.fly ? undefined : this.pos)
      this.court?.update(t, this.sky)
      this.street.update(
        t,
        dt,
        this.room || this.fly ? this.street.cat?.current || this.pos : this.pos,
        this.sky,
        this.audio,
        cam.position,
      )
    }
    this.room?.update(t, this.visited.theme, this.lit, this.visited.printed)
    const refresh =
      this.sky.sun.target.position.distanceToSquared(this.lastCenter) > 1 ||
      this.avatar ||
      t - this.lastShadows > 0.76
    if (force || refresh || (this.changed && t - this.lastShadows > 0.13)) {
      this.renderer.shadowMap.needsUpdate = true
      this.lastCenter.copy(this.sky.sun.target.position)
      this.lastShadows = t
    }
    this.renderer.shadowMap.autoUpdate = false
    this.draw()
  }
  get portrait() {
    if (this.fly || this.ride || this.seated || this.raceIndex >= 0 || this.air > 0.001) return
    return portraitCamera(this.activeSpace, this.pos, this.yaw, this.camera.aspect)
  }
  /** Render a new view of the same 3D scene. No change to the player's position,
   * the selected costume or the live camera survives the shutter.
   */
  capture(g: CanvasRenderingContext2D, lens?: View, pose: Snap = 'normal') {
    const cam = this.camera
    const position = cam.position.clone(),
      angle = cam.rotation.clone()
    const { fov, near } = cam
    const selfie = !lens && pose !== 'normal' ? this.portrait : undefined
    const character = selfie ? this.doll : undefined
    const prev = character && {
      at: character.root.position.clone(),
      turn: character.root.rotation.y,
      running: character.running,
      shown: this.avatar && character.root.visible,
    }
    const cat = this.street.cat
    const catYaw = cat?.root.rotation.y ?? 0
    const hidden = this.street.tokens.map((o) => o.visible)
    const course = this.street.course
    const sign = course?.visible
    try {
      if (selfie && character) {
        const room = this.room,
          [x, z] = this.pos
        const toWorld = (x: number, y: number, z: number) => (room ? room.position(x, y, z) : v(x, y, z))
        const y = this.groundHeight
        const tall = this.camera.aspect < 0.82
        const offset = tall ? 0 : 0.152
        const canopy = this.lookout?.id === 'court'
        const elevation = canopy ? 1.369 : 1.121
        const yaw = selfie.yaw
        character.root.visible = true
        character.root.position.copy(toWorld(x, y, z))
        character.root.rotation.y = -yaw + (room?.info.angle || 0)
        character.running = 0
        character.pose(pose === 'wave' ? 0.15 : 1.031, 0, pose, pose === 'cheer' ? 0.205 : 0, 0)
        cam.position.copy(toWorld(selfie.x, y + 1.032, selfie.z))
        cam.lookAt(toWorld(x + offset * Math.cos(yaw), y + elevation, z + offset * Math.sin(yaw)))
        if (cat && !this.room && dist(this.pos, cat.current) < 5.5)
          cat.root.rotation.y = Math.atan2(selfie.x - cat.current[0], selfie.z - cat.current[1])
        cam.near = 0.09
        cam.fov = Math.max(selfie.field, canopy ? (tall ? 87 : 66) : 55)
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
        this.renderer.shadowMap.needsUpdate = true
      }
      this.street.tokens.forEach((o) => (o.visible = false))
      if (course) course.visible = false
      if (lens) {
        const [x, y, z, u, h, d, field] = lens
        cam.position.set(x, y, z)
        cam.lookAt(u, h, d)
        cam.fov = field
        cam.near = 1.21
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }
      this.drawFrame(true)
      g.drawImage(this.canvas, 0, 0)
    } finally {
      this.street.tokens.forEach((o, i) => (o.visible = hidden[i]))
      if (course && sign !== undefined) course.visible = sign
      if (cat) cat.root.rotation.y = catYaw
      if (character && prev) {
        character.root.visible = prev.shown
        character.root.position.copy(prev.at)
        character.root.rotation.y = prev.turn
        character.running = prev.running
        character.pose(this.t, this.speed, this.t < this.poseTill ? this.pose : 'normal', this.air, 0)
        this.renderer.shadowMap.needsUpdate = true
      }
      if (lens || selfie || hidden.includes(true) || sign) {
        cam.position.copy(position)
        cam.rotation.copy(angle)
        cam.fov = fov
        cam.near = near
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
        this.drawFrame(true)
      }
    }
  }
  drawFrame(force = false) {
    if (this.district.visible) this.sky.bake(this.city === 'dubai' ? [-45, 20, 94] : [0, 17, 64])
    if (this.district.visible) this.pool.update(this.camera, this.t, this.quality === 0 ? 0.58 : 1, force)
    this.renderer.render(this.scene, this.camera)
    this.changed = false
  }
  resume = () => {
    this.lastFrame = performance.now()
    const update = (now: number) => {
      requestAnimationFrame(update)
      if (document.hidden) {
        this.lastFrame = now
        return
      }
      if (
        this.isPaused &&
        !this.changed &&
        this.zone !== 'concert' &&
        this.zone !== 'studio' &&
        !this.interrupt
      ) {
        this.lastFrame = now
        return
      }
      const delta = (now - this.lastFrame) * 0.001
      const moving =
        this.input.active || this.speed > 0 || this.air > 0 || this.changed || this.nav.length
      let max = this.quality === 0 ? 36 : 60
      if (!moving && !this.avatar) max = this.fly ? 9 : 24
      if (this.isPaused && !this.changed && this.zone !== 'concert') max = 9
      if (!this.changed && delta < 1 / max - 0.002) return
      this.lastFrame = now
      const dt = clamp(delta, 0.001, 0.105)
      if (!this.isPaused) this.quiet = moving ? 0 : this.quiet + dt
      this.tick(dt)
      this.drawFrame()
      if (moving && delta > 0.044 && delta < 0.38 && this.quality === 1) {
        this.warmup++
        if (this.warmup > 27 && this.ratio > 0.87) {
          this.performanceHint *= 0.85
          this.warmup = 0
          this.resize()
        }
      }
    }
    requestAnimationFrame(update)
  }
}
