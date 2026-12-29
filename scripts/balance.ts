import { CARDS, CARD_BY_ID } from '../src/content/cards.ts'
import { FIRST_STAGE } from '../src/content/stages.ts'
import { pickCard } from '../src/sim/draft.ts'
import { step } from '../src/sim/step.ts'
import { createWorld, type World } from '../src/sim/world.ts'

type Player = (world: World, roll: () => number) => string

const randomPlayer: Player = (world, roll) => world.offer[Math.floor(roll() * world.offer.length)]!

const sensiblePlayer: Player = (world) => {
  const owned = CARDS.filter((card) => card.unlocks && world.owned[card.id]).length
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

const runs = Number(process.argv[2] ?? 200)
const players: Record<string, Player> = { random: randomPlayer, sensible: sensiblePlayer }

for (const [name, choose] of Object.entries(players)) {
  const worlds = Array.from({ length: runs }, (_, seed) => {
    const world = createWorld(seed + 1, FIRST_STAGE)
    let state = seed + 1
    const roll = () => (state = (state * 48271) % 2147483647) / 2147483647
    while (world.phase !== 'won' && world.phase !== 'lost') {
      if (world.phase === 'draft') pickCard(world, choose(world, roll))
      else step(world)
      world.events.length = 0
    }
    return world
  })
  const wins = worlds.filter((world) => world.phase === 'won')
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
  const losses = new Map<number, number>()
  for (const world of worlds) if (world.phase === 'lost') losses.set(world.wave, (losses.get(world.wave) ?? 0) + 1)
  const total = mean(worlds.map((world) => Object.values(world.damageDealt).reduce((a, b) => a + b, 0)))
  console.log(`${name}: ${((wins.length / runs) * 100).toFixed(1)}% wins over ${runs} runs`)
  console.log(`  run length ${(mean(worlds.map((world) => world.time)) / 60).toFixed(1)} min, level ${mean(worlds.map((world) => world.level)).toFixed(1)}, wall left on a win ${mean(wins.map((world) => (world.hull / world.stats.hullMax) * 100)).toFixed(0)}%`)
  console.log(`  losses by wave: ${[...losses].sort((a, b) => a[0] - b[0]).map(([wave, count]) => `${wave}:${count}`).join(' ') || 'none'}`)
  console.log(`  damage share: ${(['railgun', 'mortar', 'coil', 'well'] as const).map((skill) => `${skill} ${((mean(worlds.map((world) => world.damageDealt[skill])) / total) * 100).toFixed(0)}%`).join(', ')}`)
  for (const skill of ['mortar', 'coil', 'well']) {
    const holders = worlds.filter((world) => world.owned[`${skill}-unlock`])
    console.log(`  with ${skill}: ${((holders.filter((world) => world.phase === 'won').length / Math.max(1, holders.length)) * 100).toFixed(0)}% wins (${holders.length} runs)`)
  }
}
