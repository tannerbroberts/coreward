import { CHIPS } from '../src/content/chips.ts'
import { STAGES, THREAT_LEVELS } from '../src/content/stages.ts'
import { WORKSHOP } from '../src/content/workshop.ts'
import { bankProgress, buy, canBuy, chipLevel, emptyHaul, isStageOpen, loadoutFor, medalsOn, MEDAL_COUNT, slotCount, totalMedals, workshopCost } from '../src/meta/progress.ts'
import { newSave, type Save } from '../src/meta/save.ts'
import { createWorld } from '../src/sim/world.ts'
import { createRoll, playRun, sensiblePlayer } from './players.ts'

const RUN_LIMIT = 200
const careers = Number(process.argv[2] ?? 12)
const CHIP_TASTE = ['coil-kit', 'tesla', 'fault-finder', 'phosphor', 'mortar-kit', 'trophy', 'loaded-dice', 'tungsten', 'bulwark', 'reclaimer', 'neutron', 'well-kit', 'glass-engine']

const spend = (save: Save): void => {
  for (;;) {
    const next = WORKSHOP.filter((item) => canBuy(save, item)).sort((a, b) => workshopCost(save, a) - workshopCost(save, b))[0]
    if (!next) break
    buy(save, next)
  }
  save.equipped = CHIPS.filter((chip) => chipLevel(save, chip) > 0)
    .sort((a, b) => CHIP_TASTE.indexOf(a.id) - CHIP_TASTE.indexOf(b.id))
    .slice(0, slotCount(save))
    .map((chip) => chip.id)
}

const nextTarget = (save: Save, attempt: number) => {
  const targets = STAGES.map((stage, index) => ({ stage, threat: medalsOn(save, stage), difficulty: stage.hpScale * 1.22 ** medalsOn(save, stage) + index * 0.001 }))
    .filter(({ stage, threat }) => isStageOpen(save, stage) && threat < THREAT_LEVELS)
    .sort((a, b) => a.difficulty - b.difficulty)
  return targets[attempt % Math.min(2, targets.length)]!
}

const medalRuns: number[][] = Array.from({ length: MEDAL_COUNT }, () => [])
const medalMinutes: number[][] = Array.from({ length: MEDAL_COUNT }, () => [])
let finished = 0
let wins = 0
let played = 0
let workshopDone = 0
const lossesByStage = new Map<string, number>()
for (let career = 1; career <= careers; career++) {
  const save = newSave()
  const roll = createRoll(career * 7919)
  let minutes = 0
  let losingStreak = 0
  let shopRun = 0
  for (let run = 1; run <= RUN_LIMIT && totalMedals(save) < MEDAL_COUNT; run++) {
    const { stage, threat } = nextTarget(save, losingStreak)
    const world = playRun(createWorld(career * 1000 + run, stage, loadoutFor(save, threat)), sensiblePlayer, roll)
    const before = totalMedals(save)
    bankProgress(save, emptyHaul(), world, roll)
    spend(save)
    played += 1
    minutes += world.time / 60
    if (world.phase === 'won') wins += 1
    else lossesByStage.set(`${stage.name} ${threat}`, (lossesByStage.get(`${stage.name} ${threat}`) ?? 0) + 1)
    losingStreak = world.phase === 'won' ? 0 : losingStreak + 1
    if (shopRun === 0 && WORKSHOP.every((item) => save.workshop[item.id] === item.max)) shopRun = run
    if (totalMedals(save) > before) {
      medalRuns[before]!.push(run)
      medalMinutes[before]!.push(minutes)
    }
  }
  if (totalMedals(save) === MEDAL_COUNT) finished += 1
  workshopDone += shopRun
}

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? NaN
console.log(`${finished} of ${careers} careers earned every medal within ${RUN_LIMIT} runs; ${((wins / played) * 100).toFixed(0)}% of runs won; workshop finished around run ${(workshopDone / careers).toFixed(0)}`)
console.log(medalRuns.map((runs, index) => `medal ${index + 1}: run ${median(runs)}, ${(median(medalMinutes[index]!) / 60).toFixed(1)} h (${runs.length})`).join('\n'))
console.log(`losses: ${[...lossesByStage].sort((a, b) => b[1] - a[1]).map(([name, losses]) => `${name}: ${losses}`).join(', ')}`)
