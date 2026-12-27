import { clamp } from './space'
const controls = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'ShiftLeft',
  'ShiftRight',
]
export class Inputs {
  keys = new Set<string>()
  stick = [0, 0]
  sensitivity = 1
  dx = 0
  dy = 0
  zoom = 0
  onTap: (x: number, y: number) => void = () => {}
  onKey: (key: string) => void = () => {}
  onMenu: (key: string) => void = () => {}
  focus = () => false
  constructor(canvas: HTMLCanvasElement) {
    const fingers = new Map<number, [number, number]>()
    let move = 0,
      start = 0,
      oldPinch = 0
    this.reset = () => {
      fingers.clear()
      this.keys.clear()
      this.stick = [0, 0]
      this.dx = 0
      this.dy = 0
      this.zoom = 0
      const knob = document.getElementById('knob')
      if (knob) knob.style.transform = ''
      document.querySelectorAll('.moving').forEach((b) => b.classList.remove('moving'))
    }
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (this.focus()) {
        if ((e.code === 'Escape' || e.code === 'KeyM' || e.code.startsWith('Digit')) && !e.repeat)
          this.onMenu(e.code)
        return
      }
      if (e.target instanceof HTMLInputElement) return
      if (
        e.code === 'Space' &&
        e.target instanceof HTMLButtonElement &&
        e.target.matches(':focus-visible')
      )
        return
      if (controls.includes(e.code)) e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat) this.onKey(e.code)
    })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', this.reset)
    document.addEventListener('visibilitychange', this.reset)
    canvas.addEventListener('pointerdown', (e) => {
      if (this.focus() || e.button > 0) return
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, [e.clientX, e.clientY])
      move = 0
      start = performance.now()
      oldPinch = 0
    })
    canvas.addEventListener('pointermove', (e) => {
      const last = fingers.get(e.pointerId)
      if (!last || this.focus()) return
      fingers.set(e.pointerId, [e.clientX, e.clientY])
      if (fingers.size === 2) {
        const [a, b] = Array.from(fingers.values())
        const l = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (oldPinch) this.zoom -= (l - oldPinch) * 0.116
        oldPinch = l
        move = 100
        return
      }
      const dx = e.clientX - last[0],
        dy = e.clientY - last[1]
      move += Math.abs(dx) + Math.abs(dy)
      const k = this.sensitivity * (e.pointerType === 'touch' ? 0.0051 : 0.00366)
      this.dx -= dx * k
      this.dy += dy * k
    })
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(name, (ev) => {
        const e = ev as PointerEvent
        if (
          fingers.delete(e.pointerId) &&
          name === 'pointerup' &&
          move < 4 &&
          performance.now() - start < 335
        )
          this.onTap(e.clientX, e.clientY)
        oldPinch = 0
      })
    }
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.focus()) {
          e.preventDefault()
          this.zoom += clamp(e.deltaY * (e.deltaMode === 1 ? 1.21 : 0.051), -9, 9)
        }
      },
      { passive: false },
    )
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  }
  reset: () => void
  mobile() {
    let joyId = -1
    const joy = document.getElementById('joy')!,
      knob = document.getElementById('knob')!
    const motion = (e: PointerEvent) => {
      if (e.pointerId !== joyId) return
      const rect = joy.getBoundingClientRect()
      const x = e.clientX - (rect.x + rect.width / 2),
        y = e.clientY - (rect.y + rect.height / 2)
      const f = 1 / Math.max(rect.width * 0.369, Math.hypot(x, y))
      this.stick = [x * f, -y * f]
      knob.style.transform =
        'translate(' + x * f * rect.width * 0.31 + 'px,' + y * f * rect.width * 0.31 + 'px)'
    }
    joy.addEventListener('pointerdown', (e) => {
      joyId = e.pointerId
      joy.setPointerCapture(e.pointerId)
      motion(e)
    })
    joy.addEventListener('pointermove', motion)
    joy.addEventListener('lostpointercapture', () => {
      this.stick = [0, 0]
      knob.style.transform = ''
      joyId = -1
    })
    document.querySelectorAll<HTMLButtonElement>('[data-hold]').forEach((btn) => {
      const key = btn.dataset.hold!
      btn.addEventListener('pointerdown', (e) => {
        btn.setPointerCapture(e.pointerId)
        this.keys.add(key)
        this.onKey(key)
        btn.classList.add('moving')
      })
      btn.addEventListener('lostpointercapture', () => {
        this.keys.delete(key)
        btn.classList.remove('moving')
      })
    })
  }
  down = (code: string) => (this.keys.has(code) ? 1 : 0)
  get active() {
    return (
      this.stick.some((n) => n !== 0) ||
      controls.some(this.down) ||
      this.dx !== 0 ||
      this.dy !== 0 ||
      this.zoom !== 0
    )
  }
  read() {
    const a = this.down
    const x = this.stick[0] + a('KeyD') - a('KeyA'),
      z = this.stick[1] + a('KeyW') - a('KeyS')
    const speed = Math.max(1, Math.hypot(x, z))
    const mobile = Math.hypot(...this.stick)
    const boost = !!(a('ShiftLeft') + a('ShiftRight')) || mobile > 0.928
    const input = {
      x: x / speed,
      z: z / speed,
      up: a('KeyE') + a('Space') - a('KeyQ'),
      boost,
      turn: a('ArrowRight') - a('ArrowLeft'),
      tilt: a('ArrowUp') - a('ArrowDown'),
      dx: this.dx,
      dy: this.dy,
      zoom: this.zoom,
    }
    this.dx = this.dy = this.zoom = 0
    return input
  }
}
