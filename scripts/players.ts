import { CARD_BY_ID } from '../src/content/cards.ts'
import { SKILL_IDS } from '../src/content/skills.ts'
import { pickCard } from '../src/sim/draft.ts'
import { step } from '../src/sim/step.ts'
import type { World } from '../src/sim/world.ts'

export type Player = (world: World, roll: () => number) => string

export const createRoll = (seed: number): (() => number) => {
  let state = seed
  return () => (state = (state * 48271) % 2147483647) / 2147483647
}

export const randomPlayer: Player = (world, roll) => world.offer[Math.floor(roll() * world.offer.length)]!

export const sensiblePlayer: Player = (world) => {
  const owned = SKILL_IDS.filter((skill) => skill !== 'railgun' && world.stats[`${skill}Owned`] > 0).length
  const score = (id: string): number => {
    const card = CARD_BY_ID.get(id)!
    if (card.group === 'combo') return 10
    if (card.unlocks) return owned < 2 ? 9 : 3
    if (id === 'core-repair') return world.hull < world.stats.hullMax * 0.5 ? 8 : 0
    if (/damage|rate|barrel|shells|chains/.test(id)) return 6
    return 4
  }
  return [...world.offer].sort((a, b) => score(b) - score(a))[0]!
}

export const playRun = (world: World, player: Player, roll: () => number): World => {
  while (world.phase !== 'won' && world.phase !== 'lost') {
    if (world.phase === 'draft') pickCard(world, player(world, roll))
    else step(world)
    world.events.length = 0
  }
  return world
}

