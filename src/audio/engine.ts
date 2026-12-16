/* Musikita generative audio engine.
   Every dummy track gets a deterministic, browser-generated arrangement
   (pad + bass + pluck melody + soft percussion) derived from its id/genre,
   so pressing play actually produces sound — no audio files, no network.
   Position is read from the AudioContext clock for accurate seek/progress. */

export interface EngineTrack {
  id: string
  title: string
  artist: string
  album: string
  seconds: number
  hue: number
  genre: string
}

const TEMPO: Record<string, number> = {
  Indie: 92,
  Pop: 104,
  Akustik: 84,
  Jazz: 96,
  Rock: 118,
  'Lo-fi': 76,
  'R&B': 88,
}

/* I–V–vi–IV and friends, as semitone offsets from the root. */
const PROGRESSIONS: number[][] = [
  [0, 7, 9, 5],
  [0, 9, 5, 7],
  [9, 5, 0, 7],
  [0, 5, 9, 7],
]

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16]

function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

/* Deterministic pseudo-random in [0,1) for a (seed, bar, step) cell. */
function cellRand(seed: number, bar: number, step: number, salt: number): number {
  const x = Math.sin((seed * 1000 + bar * 127.1 + step * 311.7 + salt * 74.7) * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

interface Arrangement {
  tempo: number
  root: number // MIDI root note
  progression: number[]
  seed: number
  stepDur: number // one 8th note, seconds
  barDur: number
}

function arrange(t: EngineTrack): Arrangement {
  const seed = hashSeed(t.id + t.title)
  const tempo = TEMPO[t.genre] ?? 92
  const roots = [48, 50, 52, 53, 55, 57] // C D E F G A
  const root = roots[Math.floor(seed * roots.length) % roots.length]
  const progression = PROGRESSIONS[Math.floor(seed * 997) % PROGRESSIONS.length]
  const beat = 60 / tempo
  return { tempo, root, progression, seed, stepDur: beat / 2, barDur: beat * 4 }
}

export class GenerativeEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private timer: number | null = null
  private active: AudioScheduledSourceNode[] = []
  private track: EngineTrack | null = null
  private arr: Arrangement | null = null
  private playing = false
  private pausedPos = 0
  private startCtxTime = 0
  private startPos = 0
  private nextStep = 0
  private nextStepTime = 0
  onEnded: (() => void) | null = null

  private ensureCtx(): AudioContext | null {
    if (this.ctx) return this.ctx
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    this.ctx = new AC()
    const comp = this.ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 4
    comp.connect(this.ctx.destination)
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.55
    this.master.connect(comp)
    return this.ctx
  }

  load(track: EngineTrack, autoplay: boolean) {
    this.stopNodes()
    this.track = track
    this.arr = arrange(track)
    this.pausedPos = 0
    this.playing = false
    if (autoplay) void this.play()
  }

  async play() {
    const ctx = this.ensureCtx()
    if (!ctx || !this.track || !this.arr) return
    if (ctx.state === 'suspended') await ctx.resume()
    this.playing = true
    this.startCtxTime = ctx.currentTime + 0.06
    this.startPos = this.pausedPos
    this.nextStep = Math.floor(this.pausedPos / this.arr.stepDur)
    this.nextStepTime = this.startCtxTime + (this.nextStep * this.arr.stepDur - this.pausedPos)
    this.scheduleLoop()
  }

  pause() {
    this.pausedPos = this.getPos()
    this.playing = false
    this.stopNodes()
  }

  seek(pos: number) {
    const clamped = Math.max(0, Math.min(pos, this.track ? this.track.seconds : pos))
    const wasPlaying = this.playing
    this.stopNodes()
    this.pausedPos = clamped
    if (wasPlaying) void this.play()
  }

  getPos(): number {
    if (!this.track) return 0
    if (!this.playing || !this.ctx) return this.pausedPos
    const p = this.startPos + (this.ctx.currentTime - this.startCtxTime)
    return Math.max(0, Math.min(p, this.track.seconds))
  }

  isPlaying(): boolean {
    return this.playing
  }

  private stopNodes() {
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    for (const n of this.active) {
      try { n.stop() } catch { /* already stopped */ }
    }
    this.active = []
  }

  private scheduleLoop() {
    if (this.timer !== null) window.clearInterval(this.timer)
    const tick = () => {
      if (!this.playing || !this.ctx || !this.track || !this.arr) return
      if (this.getPos() >= this.track.seconds - 0.05) {
        this.pause()
        this.pausedPos = this.track.seconds
        this.onEnded?.()
        return
      }
      while (this.nextStepTime < this.ctx.currentTime + 0.35) {
        this.scheduleStep(this.nextStep, this.nextStepTime)
        this.nextStep += 1
        this.nextStepTime += this.arr.stepDur
      }
    }
    tick()
    this.timer = window.setInterval(tick, 90)
  }

  private scheduleStep(step: number, when: number) {
    if (!this.ctx || !this.master || !this.arr || !this.track) return
    const { root, progression, seed, barDur } = this.arr
    const bar = Math.floor(step / 8)
    const s = step % 8
    const chordRoot = root + progression[bar % progression.length]
    const isMinor = progression[bar % progression.length] === 9
    const third = isMinor ? 3 : 4

    if (s === 0) {
      // Pad: chord tones, slow attack.
      for (const iv of [0, third, 7]) {
        this.tone(midiToFreq(chordRoot + 12 + iv), when, barDur * 1.05, 0.045, 'triangle', 0.5)
      }
      this.tone(midiToFreq(chordRoot - 12), when, barDur * 0.5, 0.11, 'sine', 0.02) // bass root
      this.kick(when)
    }
    if (s === 4) {
      this.tone(midiToFreq(chordRoot - 12 + 7), when, barDur * 0.4, 0.07, 'sine', 0.02) // bass fifth
      this.kick(when)
    }
    if (s === 2 || s === 6) this.hat(when)

    // Pluck melody: deterministic pentatonic wander, rests included.
    const r = cellRand(seed, bar, s, 1)
    if (r > 0.38) {
      const idx = Math.floor(cellRand(seed, bar, s, 2) * PENTA.length) % PENTA.length
      const note = chordRoot + 12 + PENTA[idx]
      this.tone(midiToFreq(note), when, this.arr.stepDur * 1.8, 0.09, 'sine', 0.005)
      if (cellRand(seed, bar, s, 3) > 0.72) {
        this.tone(midiToFreq(note + 12), when + this.arr.stepDur / 2, this.arr.stepDur, 0.035, 'sine', 0.005)
      }
    }
  }

  private tone(freq: number, when: number, dur: number, vol: number, type: OscillatorType, attack: number) {
    if (!this.ctx || !this.master) return
    const osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.value = freq
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(vol, when + attack)
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur)
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2400
    osc.connect(lp)
    lp.connect(g)
    g.connect(this.master)
    osc.start(when)
    osc.stop(when + dur + 0.05)
    this.active.push(osc)
    osc.onended = () => { this.active = this.active.filter((n) => n !== osc) }
  }

  private kick(when: number) {
    if (!this.ctx || !this.master) return
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(120, when)
    osc.frequency.exponentialRampToValueAtTime(45, when + 0.12)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.16, when)
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.16)
    osc.connect(g)
    g.connect(this.master)
    osc.start(when)
    osc.stop(when + 0.2)
    this.active.push(osc)
    osc.onended = () => { this.active = this.active.filter((n) => n !== osc) }
  }

  private hat(when: number) {
    if (!this.ctx || !this.master) return
    const len = Math.floor(this.ctx.sampleRate * 0.04)
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7000
    const g = this.ctx.createGain()
    g.gain.value = 0.03
    src.connect(hp)
    hp.connect(g)
    g.connect(this.master)
    src.start(when)
    this.active.push(src)
    src.onended = () => { this.active = this.active.filter((n) => n !== src) }
  }
}
