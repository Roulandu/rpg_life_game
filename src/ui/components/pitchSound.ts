/** 与画面共用实时比分、触球人和横向位置，不从赛后结果预播。 */
export function scoringEnd(oldHome: number, oldAway: number, home: number, away: number) {
  if (home > oldHome && away > oldAway) return 0.5
  if (home > oldHome) return 1
  if (away > oldAway) return 0
}

export class PitchSound {
  private readonly ctx = new AudioContext()
  private readonly abort = new AbortController()
  private readonly filter = this.ctx.createBiquadFilter()
  private roar?: AudioBuffer

  async start() {
    document.addEventListener('visibilitychange', this.visibility, { signal: this.abort.signal })
    await this.ctx.resume()
    const [bed, cheer] = await Promise.all([this.load('terrace'), this.load('roar')])
    if (this.abort.signal.aborted) return
    this.roar = cheer
    const crowd = this.ctx.createBufferSource()
    crowd.buffer = bed
    crowd.loop = true
    const level = this.ctx.createGain()
    level.gain.value = 0.54
    crowd.connect(level).connect(this.filter).connect(this.ctx.destination)
    crowd.start()
    this.visibility()
  }

  private async load(name: string) {
    const res = await fetch(`${import.meta.env.BASE_URL}${name}.mp3`, { signal: this.abort.signal })
    if (!res.ok) throw new Error('场边录音不可用')
    return this.ctx.decodeAudioData(await res.arrayBuffer())
  }

  private visibility = () => {
    const request = document.hidden ? this.ctx.suspend() : this.ctx.resume()
    void request.catch(() => undefined)
  }

  focus(quiet: boolean) {
    this.filter.frequency.setTargetAtTime(quiet ? 1250 : 15500, this.ctx.currentTime, 0.12)
  }

  goal(x: number) {
    if (!this.roar || document.hidden) return
    const cheer = this.ctx.createBufferSource()
    cheer.buffer = this.roar
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = (x - 0.5) * 0.55
    cheer.connect(pan).connect(this.ctx.destination)
    cheer.start()
  }

  touch(x: number) {
    if (document.hidden) return
    const t = this.ctx.currentTime
    const ball = this.ctx.createOscillator()
    const level = this.ctx.createGain()
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = (x - 0.5) * 1.4
    ball.frequency.setValueAtTime(143, t)
    ball.frequency.exponentialRampToValueAtTime(54, t + 0.065)
    level.gain.setValueAtTime(0, t)
    level.gain.linearRampToValueAtTime(0.055, t + 0.003)
    level.gain.exponentialRampToValueAtTime(0.0001, t + 0.13)
    ball.connect(level).connect(pan).connect(this.ctx.destination)
    const wall = this.ctx.createDelay()
    const echo = this.ctx.createGain()
    wall.delayTime.value = 0.09 + x * 0.06
    echo.gain.value = 0.16
    pan.connect(wall).connect(echo).connect(this.ctx.destination)
    ball.start()
    ball.stop(t + 0.14)
  }

  close() {
    this.abort.abort()
    void this.ctx.close().catch(() => undefined)
  }
}
