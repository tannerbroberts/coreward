export interface Rng {
  state: number
}

export const createRng = (seed: number, stream: number): Rng => ({
  state: (seed ^ Math.imul(stream + 1, 0x9e3779b1)) >>> 0,
})

export const nextRandom = (rng: Rng): number => {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0
  let mixed = rng.state
  mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
}

export const randomBetween = (rng: Rng, low: number, high: number): number => low + nextRandom(rng) * (high - low)
