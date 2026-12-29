import { STAGES } from '../src/content/stages.ts'
import { createWorld } from '../src/sim/world.ts'
import { createRoll, playRun, randomPlayer, sensiblePlayer, type Player } from './players.ts'

const runs = Number(process.argv[2] ?? 200)
const players: Record<string, Player> = { random: randomPlayer, sensible: sensiblePlayer }

for (const [name, choose] of Object.entries(players)) {
  const worlds = Array.from({ length: runs }, (_, seed) => playRun(createWorld(seed + 1, STAGES[0]!), choose, createRoll(seed + 1)))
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
