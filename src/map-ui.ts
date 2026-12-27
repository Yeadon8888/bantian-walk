import { Hud, ctrl, el, listen, button, safe } from './ui'
import { flights, views, type Spot } from './places'
import { clamp, dist } from './space'
import { type Point } from './geo'
import { icon } from './icons'
import { pointOnSheet } from './atlas'
import { cities, goCity } from './localdata'
export function openAtlas(ui: Hud) {
  const w = ui.game
  const points = w.points
  const room = !!w.room
  let active = points.find((o) => o === w.near) || points.find((o) => o === w.encounter) || points[0]
  const sheet = w.atlas
  const title = room ? w.name : cities[w.city]
  const placeTitle = room ? title : '街区地图'
  const count = room ? '' : w.total ? ' · ' + w.count + ' / ' + w.total : ''
  ui.dialog(
    'atlas',
    placeTitle,
    '<div class="sheet"><canvas id="sheet" aria-label="拖动地图或点选序号"></canvas><button id="zoomLabel"' +
      (room ? ' disabled' : '') +
      '>' +
      title +
      count +
      (room ? '' : icon('right', 15)) +
      '</button>' +
      '<div class="sheet-bar">' +
      ctrl('plus', '放大', 'plus', '', 'round') +
      ctrl('minus', '缩小', 'minus', '', 'round') +
      ctrl('center', '当前位置', 'locate', '', 'round') +
      '</div>' +
      '<a class="sheet-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>' +
      ctrl('mobileClose', '关闭地图', 'close', '', 'round mobile-close') +
      '</div>' +
      '<div class="stops"><div class="d-head"><h2>' +
      icon('map') +
      placeTitle +
      '</h2>' +
      ctrl('close', '关闭地图', 'close', '', 'round') +
      '</div>' +
      '<div class="list" id="list">' +
      points
        .map(
          (o, i) =>
            '<button id="poi-' +
            o.id +
            '"><span class="digit">' +
            (i + 1) +
            '</span>' +
            safe(o.name) +
            (w.visited.seen.includes(o.id) ? icon('done', 15) : '') +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="go" id="go"></div></div>',
    'atlas',
    true,
  )
  listen('mobileClose', ui.close)
  if (!room) listen('zoomLabel', ui.mapOptions)
  const canvas = el('sheet') as HTMLCanvasElement
  const g = canvas.getContext('2d')!
  let center: Point = room
    ? [0, 0]
    : w.city === 'bantian'
      ? [-14, 147]
      : w.city === 'custom'
        ? [0, 0]
        : [0, 60]
  let base = 1,
    scale = 1,
    zoom = 1
  const map = (p: Point) => pointOnSheet(p, center, scale, canvas.clientWidth, canvas.clientHeight)
  const render = () => {
    const W = canvas.clientWidth,
      H = canvas.clientHeight
    if (!W || !H) return
    const s = Math.min(devicePixelRatio, 2)
    if (canvas.width !== Math.round(W * s) || canvas.height !== Math.round(H * s)) {
      canvas.width = Math.round(W * s)
      canvas.height = Math.round(H * s)
    }
    g.setTransform(s, 0, 0, s, 0, 0)
    base = room
      ? Math.min(W / 33, H / 25)
      : w.city === 'bantian'
        ? Math.min(W / 505, H / 428)
        : w.city === 'dubai'
          ? Math.min(W / 542, H / 522)
          : Math.min(W / 836, H / 836)
    scale = base * zoom
    sheet.draw(
      g,
      W,
      H,
      center,
      scale,
      w.pos,
      w.yaw,
      w.nav,
      points,
      w.visited.seen ? new Set(w.visited.seen) : new Set(),
      active?.id,
    )
    if (active) {
      const [x, z] = map(active.at),
        s = active.name
      if (active.id === 'drop') {
        g.beginPath()
        g.arc(x, z, 9, 0, 2 * Math.PI)
        g.fillStyle = '#dc7f37'
        g.lineWidth = 3
        g.strokeStyle = '#fff'
        g.fill()
        g.stroke()
      }
      g.font = '600 13px system-ui'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const width = g.measureText(s).width + 22,
        q = clamp(x, width * 0.5 + 8, W - width * 0.5 - 8)
      const height = z > 53 ? z - 36 : z + 36
      if (x > 0 && x < W && z > 0 && z < H) {
        g.fillStyle = '#213e40'
        g.beginPath()
        g.roundRect(q - width * 0.5, height - 14, width, 28, 14)
        g.fill()
        g.fillStyle = '#fffefc'
        g.fillText(s, q, height)
      }
    }
  }
  const details = (o?: Spot, pan = false) => {
    if (!o) {
      const { lat, lon } = w.geoPoint
      el('go').innerHTML =
        '<h3>自由漫游</h3><p>当前位置 ' +
        lat.toFixed(5) +
        '°，' +
        lon.toFixed(5) +
        '°。点击地图中的可走区域放置目的地。</p><div class="actions">' +
        button('restore', '返回坂田', 'back') +
        button('freeClose', '继续逛逛', 'walk', 'filled') +
        '</div>'
      listen('restore', () => goCity('bantian'))
      listen('freeClose', ui.close)
      return
    }
    active = o
    for (const p of points) el('poi-' + p.id).classList.toggle('on', p.id === o.id)
    if (pan) {
      const [x, z] = map(o.at)
      if (x < 52 || x > canvas.clientWidth - 48 || z < 63 || z > canvas.clientHeight - 55)
        center = [...o.at]
    }
    const explore = !!flights[o.id]
    const scene = !!o.photo || (!!views[o.id] && !explore)
    el('go').innerHTML =
      '<h3>' +
      icon('pin', 17) +
      safe(o.name) +
      (scene ? button('scene', '取景', 'camera', 'frame-view') : '') +
      '</h3><p>' +
      safe(o.tip) +
      '</p><div class="actions">' +
      button('guide', '步行引导', 'walk') +
      button('direct', explore ? '空中全景' : '直接到达', explore ? 'fly' : 'pin', 'filled') +
      '</div>'
    listen('scene', () =>
      ui.change(() => {
        if (w.avatar) w.setAvatar(false)
        w.takeView(o)
      }),
    )
    listen('guide', () => {
      ui.close()
      w.routeTo(o)
    })
    listen('direct', () =>
      ui.change(() => {
        if (explore) {
          if (w.avatar) w.setAvatar(false)
          w.takeView(o)
        } else w.arrive(o)
      }),
    )
    render()
  }
  for (const o of points) listen('poi-' + o.id, () => details(o, true))
  const adjust = (f: number) => {
    zoom = clamp(zoom * f, room ? 0.63 : 0.29, room ? 3.45 : 12)
    render()
  }
  listen('plus', () => adjust(1.4))
  listen('minus', () => adjust(1 / 1.4))
  listen('center', () => {
    center = [...w.pos]
    zoom = room ? 1 : 1.8
    render()
  })
  const drag = new Map<number, Point>()
  let moved = false,
    travel = 0
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag.set(e.pointerId, [e.clientX, e.clientY])
    moved = drag.size > 1
    travel = 0
  }
  canvas.onpointermove = (e) => {
    const p = drag.get(e.pointerId)
    if (!p) return
    const next: Point = [e.clientX, e.clientY]
    drag.set(e.pointerId, next)
    const dx = next[0] - p[0],
      dz = next[1] - p[1]
    if (drag.size > 1) {
      const alt = Array.from(drag.entries()).find(([k]) => k !== e.pointerId)![1]
      adjust(dist(alt, next) / Math.max(1, dist(alt, p)))
      return
    }
    travel += Math.hypot(dx, dz)
    if (travel > 4) moved = true
    const [x0, z0, x1, z1] = sheet.extent
    center = [clamp(center[0] - dx / scale, x0, x1), clamp(center[1] - dz / scale, z0, z1)]
    render()
  }
  canvas.onpointercancel = (e) => drag.delete(e.pointerId)
  canvas.onpointerup = (e) => {
    drag.delete(e.pointerId)
    if (moved) return
    const b = canvas.getBoundingClientRect()
    const p: Point = [e.clientX - b.x, e.clientY - b.y]
    const nearest = points.map((o) => ({ o, d: dist(map(o.at), p) })).sort((a, b) => a.d - b.d)[0]
    if (nearest && nearest.d < 22) {
      details(nearest.o)
      el('poi-' + nearest.o.id).scrollIntoView({ block: 'nearest' })
    } else if (!room) {
      const target: Point = [
        center[0] + (p[0] - b.width * 0.5) / scale,
        center[1] + (p[1] - b.height * 0.5) / scale,
      ]
      try {
        const at = w.activeSpace.safe(target, 0.73, 66)
        details({
          id: 'drop',
          name: '自选落点',
          action: '',
          tip: '已选附近的可步行位置，距当前位置约 ' + Math.round(dist(w.pos, at)) + ' 米。',
          icon: 'pin',
          at,
        })
      } catch {
        el('go').innerHTML = '<p>这里超出当前可走区域，请点选街区内的道路或广场。</p>'
      }
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    adjust(Math.exp(-e.deltaY * 0.002))
  }
  const watch = new ResizeObserver(render)
  watch.observe(canvas)
  ui.release = () => watch.disconnect()
  render()
  details(active, true)
  if (active) el('poi-' + active.id)?.scrollIntoView({ block: 'nearest' })
}
