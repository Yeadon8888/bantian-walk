import type { Snap } from './portrait'
import { World, clockNames } from './world'
import { icon } from './icons'
import { race, type Spot } from './places'

import { dist } from './space'
import { suits } from './doll'

import { cities } from './localdata'

export const el = (id: string) => document.getElementById(id)!
export function safe(text: string) {
  const t = document.createElement('span')
  t.textContent = text
  return t.innerHTML
}
export const ctrl = (id: string, name: string, img: string, text = '', cls = 'glass') =>
  '<button id="' +
  id +
  '" class="' +
  cls +
  '" title="' +
  name +
  '" aria-label="' +
  name +
  '">' +
  icon(img) +
  (text ? '<span>' + text + '</span>' : '') +
  '</button>'
export const button = (id: string, text: string, img = '', cls = '') =>
  '<button id="' + id + '" class="' + cls + '">' + (img ? icon(img, 17) : '') + text + '</button>'
export const toggle = (id: string, on: boolean, title: string) =>
  '<button class="toggle" aria-label="' + title + '" id="' + id + '" aria-pressed="' + on + '"></button>'
export const listen = (id: string, action: (e: MouseEvent) => void) => {
  const item = el(id)
  if (item)
    item.onclick = (e) => {
      action(e)
      item.blur()
    }
}
const appName = {
  bantian: ['星河双子塔', 'GALAXY TWIN TOWERS'],
  dubai: ['哈利法塔', 'BURJ KHALIFA'],
  custom: ['地图漫游', 'CITY EXPLORER'],
}
const link =
  '<a href="https://www.openstreetmap.org/copyright" class="site-credit" target="_blank" rel="noopener">© OpenStreetMap contributors</a>'
const shown = (id: string, show: boolean) => (el(id).hidden = !show)
export class Hud {
  overlay = () => el('overlay')
  camMsg = 0
  mode = ''
  lastUpdate = -500
  lastTool = ''
  lastAction = ''
  alertTimer = 0
  previous = ''
  lastName = ''
  release?: () => void
  modalKey?: (key: string) => void
  openMap = () => {}
  mapOptions = () => {}
  settings = () => {}
  photo: (lens?: string, pose?: Snap) => void = () => {}
  picker = () => {}
  interact: (s: Spot) => void = () => {}
  reward: (id: string) => void = () => {}
  keyboard: (code: string) => void = () => {}
  constructor(public game: World) {
    const w = game,
      city = w.city
    const [title, en] = appName[city]
    el('ui').innerHTML =
      '<div class="hud">' +
      '<div class="vignette"></div><div class="brand"><span class="brush">' +
      cities[city] +
      '</span><span class="subtitle"><b>' +
      title +
      '</b><small>' +
      en +
      '</small></span></div>' +
      '<div class="top-tools">' +
      ctrl('map', '地图', 'map', '地图') +
      ctrl('sun', '切换时间', 'sun') +
      ctrl('settings', '漫游设置', 'settings') +
      ctrl('full', '全屏', 'expand') +
      '</div>' +
      '<div class="position"><button id="mini" title="打开地图" aria-label="打开地图"><canvas id="minimap" width="300" height="300"></canvas><b>N</b></button>' +
      '<button id="place"><strong id="location"></strong><small>' +
      icon('pin', 15) +
      '<span id="visits"></span></small></button></div>' +
      '<div class="hints" id="hints"></div>' +
      '<div class="modes">' +
      ctrl('character', '奶娃视角', 'avatar') +
      '<div class="glass inner-switch">' +
      button('walk', '步行', 'walk') +
      button('fly', '飞行', 'fly') +
      '</div>' +
      ctrl('take', '拍照', 'camera') +
      '</div>' +
      '<div class="route" id="route" hidden></div><div class="alert" role="status" id="alert" hidden></div><div class="actionline" id="action" hidden></div>' +
      '<div id="joy" role="group" aria-label="移动摇杆"><span id="knob"></span></div>' +
      '<div class="hotkeys"><button id="ascend" class="glass" aria-label="上升" data-hold="KeyE">' +
      icon('up') +
      '</button>' +
      '<button id="descend" class="glass" aria-label="下降" data-hold="KeyQ">' +
      icon('down') +
      '</button>' +
      '<button id="jump" class="glass" aria-label="跳跃" data-hold="Space">' +
      icon('jump') +
      '</button></div>' +
      button('backHud', '显示界面', '', 'glass') +
      '</div>' +
      link +
      '<div id="overlay"></div><div id="transition"></div>'
    w.message = this.message
    w.draw = this.render
    w.input.mobile()
    w.input.focus = () => !!this.mode
    w.input.onKey = (code) => this.handle(code)
    w.input.onMenu = (code) => {
      if (code === 'Escape' || (code === 'KeyM' && this.mode === 'atlas')) this.close()
      else this.modalKey?.(code)
    }
    const play = () => w.audio.unlock()
    addEventListener('pointerdown', play, { capture: true })
    addEventListener('keydown', play, { capture: true })
    listen('settings', () => this.settings())
    for (const key of ['map', 'mini', 'place']) listen(key, () => this.openMap())
    listen('sun', () => this.sun())
    listen('walk', () => this.fly(false))
    listen('fly', () => this.fly(true))
    listen('take', () => this.photo())
    listen('full', () => this.fullscreen())
    listen('character', () => this.picker())
    listen('backHud', () => this.hide(false))
    this.overlay().onpointerdown = (e) => {
      if (e.target === this.overlay()) this.close()
    }
    document.addEventListener('fullscreenchange', () => {
      const active = !!document.fullscreenElement
      el('full').innerHTML = icon(active ? 'shrink' : 'expand')
      el('full').title = active ? '退出全屏' : '全屏'
      w.resize()
    })
    addEventListener('resize', w.resize)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !this.mode) return
      const focusable = Array.from(
        this.overlay().querySelectorAll<HTMLElement>(
          'a,button:not(:disabled),input,select,[tabindex="0"]',
        ),
      ).filter((b) => b.offsetHeight > 0)
      const i = focusable.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        focusable.at(-1)?.focus()
      } else if (!e.shiftKey && i === focusable.length - 1) {
        e.preventDefault()
        focusable[0]?.focus()
      }
    })
  }
  handle(code: string) {
    const w = this.game
    if (this.mode) return
    if (code === 'KeyM') this.openMap()
    else if (code === 'KeyN') this.sun()
    else if (code === 'KeyP') this.photo()
    else if (code === 'KeyV' || code === 'KeyC') {
      w.setAvatar(!w.avatar)
      this.message(w.avatar ? '团团出发 · ' + suits[w.suit].name : '第一人称')
    } else if (code === 'KeyF') this.fly(!w.fly)
    else if (code === 'KeyH') this.hide(!document.body.classList.contains('focus'))
    else if (code === 'KeyK' && !w.fly && !w.room && !w.seated && w.raceIndex < 0) {
      if (!w.avatar) w.setAvatar(true)
      w.ride = !w.ride
      this.message(w.ride ? '滑板车 · Shift 加速' : '已收起滑板车')
    } else if (code === 'Slash') this.settings()
    else if (code === 'Space') w.jump()
    else if (code === 'Escape') {
      if (document.body.classList.contains('focus')) this.hide(false)
      else if (w.seated) w.stand()
      else if (w.next || w.raceIndex >= 0) this.cancel()
      else if (w.room) this.change(() => w.leave())
      else this.settings()
    } else if (code === 'KeyE' && !w.fly && w.near) this.interact(w.near)
    else if (code === 'KeyG' && w.avatar) w.setPose('wave')
    else this.keyboard(code)
  }
  hide(hide: boolean) {
    document.body.classList.toggle('focus', hide)
  }
  async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      this.message('此浏览器未开放全屏，可在设置中选择纯景模式。')
    }
  }
  sun() {
    const w = this.game
    w.setTime((w.sky.mode + 1) % 3)
    this.message(clockNames[w.sky.mode], 1200)
  }
  fly(on: boolean) {
    const w = this.game
    if (w.room) {
      if (on) this.change(() => w.leave())
      return
    }
    const entry = w.overview,
      lookout = w.lookout
    w.toggleFly(on)
    this.message(
      on
        ? '飞行 · Q 下降，E 上升'
        : entry && lookout
          ? '步行 · ' + lookout.name
          : entry
            ? w.city === 'dubai'
              ? '步行 · 哈利法塔'
              : w.city === 'bantian'
                ? '步行 · 棕榈大道'
                : '自选街区 · 步行'
            : '已落地',
      1720,
    )
    this.render()
  }
  cancel = () => {
    this.game.resetMotion()
    this.message('已结束引导', 1300)
  }
  message = (text: string, ms = 2500) => {
    el('alert').textContent = text
    shown('alert', true)
    clearTimeout(this.alertTimer)
    this.alertTimer = window.setTimeout(() => shown('alert', false), ms)
  }
  change(fn: () => void) {
    this.close()
    const f = el('transition')
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
      fn()
      this.game.changed = true
      return
    }
    f.classList.remove('show')
    f.getBoundingClientRect()
    f.classList.add('show')
    this.game.input.reset()
    setTimeout(() => {
      fn()
      this.game.changed = true
      this.game.input.reset()
    }, 126)
  }
  dialog(id: string, title: string, content: string, cls = '', custom = false) {
    this.release?.()
    this.release = undefined
    this.modalKey = undefined
    this.mode = id
    this.game.isPaused = true
    this.game.input.reset()
    document.body.classList.add('modal')
    this.overlay().innerHTML =
      '<section aria-modal="true" role="dialog" aria-label="' +
      safe(title).replaceAll('"', '&quot;') +
      '" class="dialog ' +
      cls +
      '">' +
      (custom
        ? ''
        : '<div class="d-head"><h2>' +
          safe(title) +
          '</h2>' +
          ctrl('close', '关闭', 'close', '', 'round') +
          '</div>') +
      content +
      '</section>'
    listen('close', () => this.close())
    const b = this.overlay().querySelector('button') as HTMLElement | null
    b?.focus({ preventScroll: true })
  }
  close = () => {
    this.release?.()
    this.release = undefined
    this.modalKey = undefined
    this.mode = ''
    this.overlay().innerHTML = ''
    document.body.classList.remove('modal')
    this.game.isPaused = false
    this.game.input.reset()
    this.game.changed = true
    this.game.canvas.focus({ preventScroll: true })
    this.render()
  }
  render = () => {
    const w = this.game
    if (this.mode) return
    const tool = [
      w.fly,
      w.avatar,
      w.sky.mode,
      w.zone,
      w.record.stars.length,
      !!w.next,
      w.raceIndex >= 0,
      w.seated,
      w.suit,
    ].join()
    const rebuild = this.lastTool !== tool
    if (rebuild) {
      this.lastTool = tool
      el('sun').innerHTML = icon(['sun', 'dusk', 'moon'][w.sky.mode])
      el('sun').title = '当前' + clockNames[w.sky.mode] + '，切换到' + clockNames[(w.sky.mode + 1) % 3]
      el('fly').setAttribute('aria-pressed', String(w.fly))
      el('walk').setAttribute('aria-pressed', String(!w.fly))
      el('walk').innerHTML = icon('walk') + '步行'
      el('fly').innerHTML = w.room ? icon('exit') + '返回' : icon('fly') + '飞行'
      el('character').classList.toggle('on', w.avatar)
      shown('ascend', w.fly)
      shown('descend', w.fly)
      shown('jump', !w.fly)
      el('hints').innerHTML =
        '<span><kbd>W A S D</kbd> 移动</span><span>' +
        icon('mouse', 17) +
        ' 拖动环顾</span><span><kbd>Shift</kbd> 加速</span>' +
        (w.fly
          ? '<span><kbd>Q E</kbd> 下降 / 上升</span>'
          : w.avatar && !w.room
            ? '<span><kbd>K</kbd> 滑板车</span>'
            : '<span><kbd>E</kbd> 互动</span>')
      this.game.timeHint = performance.now()
    }
    el('hints').classList.toggle('faded', performance.now() - w.timeHint > 12300)
    const key = [w.name, w.count, w.zone, w.record.stars.length, w.record.badges.length, w.avatar].join()
    if (key !== this.lastName) {
      this.lastName = key
      el('location').textContent = w.name || cities[w.city]
      el('visits').textContent = w.room
        ? '室内漫游'
        : w.city === 'custom'
          ? w.total
            ? '街拍 ' + w.record.badges.length + ' / ' + w.total
            : '地图探索'
          : w.avatar && w.street.tokens.length
            ? '星光 ' + w.record.stars.length + ' / ' + w.street.tokens.length
            : '已到访 ' + w.count + ' / ' + w.total
    }
    if (w.t - this.lastUpdate > 0.063 || rebuild || w.changed) {
      this.lastUpdate = w.t
      const g = (el('minimap') as HTMLCanvasElement).getContext('2d')!
      const p = w.pos
      w.atlas.draw(
        g,
        300,
        300,
        p,
        w.room ? 7.21 : w.fly ? Math.max(0.26, 300 / (230 + 3.36 * w.y)) : 1.424,
        p,
        w.yaw,
        w.nav,
        [],
        undefined,
        '',
        true,
      )
    }
    const a = w.near
    const showKey = tool + (a?.id || '') + w.street.cat?.follow + w.street.fountain?.on
    if (showKey !== this.lastAction) {
      this.lastAction = showKey
      shown('action', !!a)
      if (a) {
        let act = a.action
        if (w.seated) act = '起身'
        else if (a.id === 'plaza' && w.street.fountain?.on) act = '关闭音乐喷泉'
        else if (a.id === 'cat' && w.street.cat?.follow) act = '和阿饼道别'
        el('action').innerHTML =
          '<button class="glass primary" id="use">' + icon(a.icon, 18) + act + '<kbd>E</kbd></button>'
        listen('use', () => this.interact(a))
      }
      if (w.next || w.raceIndex >= 0) {
        el('route').innerHTML =
          icon('fly', 17) +
          '<span id="travel"></span>' +
          ctrl('cancel', '结束引导', 'close', '', 'cancel')
        listen('cancel', this.cancel)
      }
      shown('route', !!w.next || w.raceIndex >= 0)
    }
    if (w.next && el('travel'))
      el('travel').textContent = w.next.name + ' · ' + Math.round(dist(w.pos, w.next.at)) + ' 米'
    if (w.raceIndex >= 0 && el('travel'))
      el('travel').textContent =
        '滑板  ' +
        (w.raceIndex + 1) +
        ' / ' +
        race.length +
        '   ·   ' +
        (w.t - w.raceTime).toFixed(1) +
        ' s'
  }
}
