const scale = [
  261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880,
  987.77, 1046.5,
]
export class AudioBus {
  ctx?: AudioContext
  on = true
  unlock = () => {
    if (!this.on || !window.AudioContext) return
    this.ctx ??= new AudioContext()
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  tone(id: number, dur = 0.65, delay = 0, volume = 0.095, chime = false) {
    if (!this.on || !this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime + delay
    for (const [harmonic, level] of chime
      ? [
          [1, 1],
          [2.77, 0.22],
          [4.12, 0.086],
        ]
      : [
          [1, 1],
          [2, 0.22],
          [3, 0.087],
        ]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = (scale[id] || 440) * harmonic
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(level * volume, t + 0.014)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + dur + 0.02)
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
      }
    }
  }
  success() {
    this.tone(7, 0.46, 0, 0.066)
    this.tone(9, 0.73, 0.12, 0.053)
  }
  bells() {
    ;[7, 11, 9, 8, 12, 11, 14].forEach((n, j) => this.tone(n, 2.71, j * 0.237, 0.058, true))
  }
}
