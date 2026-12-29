import type { WorldEvent } from '../sim/world.ts'

interface Tone { wave: OscillatorType; from: number; to: number; length: number; volume: number; gap: number }

const TONES = {
  shot: { wave: 'square', from: 320, to: 160, length: 0.05, volume: 0.025, gap: 0.08 },
  kill: { wave: 'triangle', from: 260, to: 90, length: 0.09, volume: 0.06, gap: 0.05 },
  blast: { wave: 'sawtooth', from: 130, to: 34, length: 0.24, volume: 0.09, gap: 0.1 },
  arc: { wave: 'sawtooth', from: 1500, to: 500, length: 0.07, volume: 0.03, gap: 0.12 },
  well: { wave: 'sine', from: 80, to: 210, length: 0.5, volume: 0.1, gap: 0.3 },
  wallHit: { wave: 'square', from: 110, to: 50, length: 0.14, volume: 0.07, gap: 0.15 },
  wave: { wave: 'triangle', from: 330, to: 495, length: 0.3, volume: 0.09, gap: 0.5 },
  phase: { wave: 'triangle', from: 700, to: 200, length: 0.4, volume: 0.1, gap: 0.5 },
  draft: { wave: 'triangle', from: 440, to: 880, length: 0.22, volume: 0.1, gap: 0.1 },
} satisfies Record<string, Tone>

type ToneName = keyof typeof TONES
const MUTE_KEY = 'coreward.muted'

export const createSound = () => {
  let context: AudioContext | null = null
  let muted = localStorage.getItem(MUTE_KEY) === '1'
  const lastPlayed = new Map<ToneName, number>()

  const play = (name: ToneName): void => {
    if (muted || !context) return
    const tone: Tone = TONES[name]
    const now = context.currentTime
    if (now - (lastPlayed.get(name) ?? -1) < tone.gap) return
    lastPlayed.set(name, now)
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = tone.wave
    oscillator.frequency.setValueAtTime(tone.from, now)
    oscillator.frequency.exponentialRampToValueAtTime(tone.to, now + tone.length)
    gain.gain.setValueAtTime(tone.volume, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.length)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + tone.length)
  }

  return {
    wake: (): void => {
      context ??= new AudioContext()
      void context.resume()
    },
    play,
    consume: (events: WorldEvent[]): void => {
      for (const event of events) if (event.kind !== 'hit' && event.kind !== 'heal') play(event.kind)
    },
    isMuted: (): boolean => muted,
    toggle: (): void => {
      muted = !muted
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
    },
  }
}
