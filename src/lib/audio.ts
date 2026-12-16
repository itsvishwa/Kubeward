/**
 * Sound effects and ambient music, synthesized with the Web Audio API
 * (design spec §9): no audio files, so nothing to license or download.
 *
 * Browsers only allow audio after a user gesture, so the AudioContext is
 * created lazily and resumed on the first click or key press. Every effect
 * checks the sound setting itself, so callers can fire them unconditionally.
 */
import { useSettings } from '@/store/settingsStore'

let ctx: AudioContext | undefined
let master: GainNode | undefined

/** The shared context and master gain, or undefined where Web Audio is missing. */
function audio(): { ctx: AudioContext; out: GainNode } | undefined {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return undefined
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.35
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return { ctx, out: master! }
}

/** Resume audio on the first gesture (needed when music was left on). */
export function unlockAudioOnGesture(): () => void {
  const unlock = () => {
    if (ctx?.state === 'suspended') void ctx.resume()
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  return () => {
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
}

interface Tone {
  freq: number
  /** Start, relative to now, in seconds. */
  at?: number
  dur: number
  type?: OscillatorType
  gain?: number
  /** Glide to this frequency by the end of the note. */
  slideTo?: number
}

/** Plays notes with a short attack and an exponential release (no clicks). */
function play(tones: Tone[]) {
  if (!useSettings.getState().soundEnabled) return
  const a = audio()
  if (!a) return
  const now = a.ctx.currentTime
  for (const t of tones) {
    const start = now + (t.at ?? 0)
    const osc = a.ctx.createOscillator()
    const env = a.ctx.createGain()
    osc.type = t.type ?? 'sine'
    osc.frequency.setValueAtTime(t.freq, start)
    if (t.slideTo) osc.frequency.exponentialRampToValueAtTime(t.slideTo, start + t.dur)
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(t.gain ?? 0.5, start + 0.015)
    env.gain.exponentialRampToValueAtTime(0.0001, start + t.dur)
    osc.connect(env).connect(a.out)
    osc.start(start)
    osc.stop(start + t.dur + 0.05)
  }
}

/** A short burst of filtered noise, for impacts. */
function noise(dur: number, cutoff: number, gain: number) {
  if (!useSettings.getState().soundEnabled) return
  const a = audio()
  if (!a) return
  const frames = Math.floor(a.ctx.sampleRate * dur)
  const buffer = a.ctx.createBuffer(1, frames, a.ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames)
  const src = a.ctx.createBufferSource()
  const filter = a.ctx.createBiquadFilter()
  const env = a.ctx.createGain()
  src.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  env.gain.value = gain
  src.connect(filter).connect(env).connect(a.out)
  src.start()
}

export const sfx = {
  /** Two bright rising notes. */
  correct: () =>
    play([
      { freq: 660, dur: 0.12, type: 'triangle', gain: 0.35 },
      { freq: 990, at: 0.08, dur: 0.18, type: 'triangle', gain: 0.3 },
    ]),
  /** A soft falling tone: noticeable, not punishing. */
  wrong: () => play([{ freq: 220, slideTo: 150, dur: 0.28, type: 'sawtooth', gain: 0.12 }]),
  /** A thud and crack when an answer lands on a boss. */
  bossHit: () => {
    noise(0.18, 1800, 0.5)
    play([{ freq: 120, slideTo: 50, dur: 0.25, type: 'sine', gain: 0.6 }])
  },
  /** Losing a heart in a boss fight. */
  heartLost: () =>
    play([
      { freq: 300, dur: 0.12, type: 'square', gain: 0.08 },
      { freq: 200, at: 0.12, dur: 0.22, type: 'square', gain: 0.08 },
    ]),
  /** A rising arpeggio for a cleared level, a won boss or a rank-up. */
  levelUp: () =>
    play(
      [523, 659, 784, 1047].map((freq, i) => ({
        freq,
        at: i * 0.09,
        dur: 0.3,
        type: 'triangle' as const,
        gain: 0.3,
      })),
    ),
  /** A short low phrase for a failed level. */
  fail: () =>
    play([
      { freq: 392, dur: 0.2, type: 'triangle', gain: 0.25 },
      { freq: 311, at: 0.18, dur: 0.35, type: 'triangle', gain: 0.25 },
    ]),
}

// --- Ambient music -----------------------------------------------------------

/** Slow chord cycle (A minor feel); each chord holds for CHORD_SECONDS. */
const CHORDS = [
  [110, 164.81, 220, 261.63],
  [87.31, 130.81, 174.61, 220],
  [98, 146.83, 196, 246.94],
  [82.41, 123.47, 164.81, 207.65],
]
const CHORD_SECONDS = 8

let music: { stop: () => void } | undefined

/**
 * Starts a quiet generated pad: detuned oscillators through a slowly moving
 * low-pass filter, cross-fading between chords. Safe to call repeatedly.
 */
export function startMusic() {
  if (music) return
  const a = audio()
  if (!a) return
  const { ctx: c } = a
  const bus = c.createGain()
  bus.gain.setValueAtTime(0.0001, c.currentTime)
  bus.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 3)
  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 700
  const lfo = c.createOscillator()
  const lfoDepth = c.createGain()
  lfo.frequency.value = 0.05
  lfoDepth.gain.value = 300
  lfo.connect(lfoDepth).connect(filter.frequency)
  lfo.start()
  filter.connect(bus).connect(a.out)

  let index = 0
  const voices: OscillatorNode[] = []
  const playChord = () => {
    const start = c.currentTime
    for (const freq of CHORDS[index % CHORDS.length]!) {
      for (const detune of [-6, 6]) {
        const osc = c.createOscillator()
        const env = c.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        osc.detune.value = detune
        env.gain.setValueAtTime(0.0001, start)
        env.gain.exponentialRampToValueAtTime(0.08, start + 2.5)
        env.gain.setValueAtTime(0.08, start + CHORD_SECONDS - 0.5)
        env.gain.exponentialRampToValueAtTime(0.0001, start + CHORD_SECONDS + 2.5)
        osc.connect(env).connect(filter)
        osc.start(start)
        osc.stop(start + CHORD_SECONDS + 2.6)
        voices.push(osc)
        osc.onended = () => voices.splice(voices.indexOf(osc), 1)
      }
    }
    index++
  }
  playChord()
  const timer = window.setInterval(playChord, CHORD_SECONDS * 1000)

  music = {
    stop: () => {
      window.clearInterval(timer)
      const t = c.currentTime
      bus.gain.cancelScheduledValues(t)
      bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0001), t)
      bus.gain.exponentialRampToValueAtTime(0.0001, t + 1.5)
      window.setTimeout(() => {
        for (const v of [...voices]) v.stop()
        lfo.stop()
        bus.disconnect()
      }, 1600)
    },
  }
}

export function stopMusic() {
  music?.stop()
  music = undefined
}
