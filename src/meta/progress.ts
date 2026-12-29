import { CHIPS, CHIP_BY_ID, COPIES_FOR_LEVEL, MEDALS_FOR_SLOT } from '../content/chips.ts'
import { STAGES, THREAT_LEVELS } from '../content/stages.ts'
import type { ChipDef, Effect, StageDef, WorkshopDef } from '../content/types.ts'
import { WORKSHOP } from '../content/workshop.ts'
import type { Loadout, World } from '../sim/world.ts'
import type { Save } from './save.ts'

const MAXED_CHIP_SCRAP = 30
const CHIP_WAVES = [10, 15]
const CHIPS_ON_WIN = 2
const MEDAL_SCRAP = 60

export const medalsOn = (save: Save, stage: StageDef): number => Math.min(THREAT_LEVELS, save.medals[stage.id] ?? 0)
export const totalMedals = (save: Save): number => STAGES.reduce((sum, stage) => sum + medalsOn(save, stage), 0)
export const MEDAL_COUNT = STAGES.length * THREAT_LEVELS
export const isStageOpen = (save: Save, stage: StageDef): boolean => totalMedals(save) >= stage.medalsNeeded
export const isThreatOpen = (save: Save, stage: StageDef, threat: number): boolean => threat <= medalsOn(save, stage)
export const slotCount = (save: Save): number => MEDALS_FOR_SLOT.filter((needed) => totalMedals(save) >= needed).length

export const workshopLevel = (save: Save, item: WorkshopDef): number => Math.min(item.max, save.workshop[item.id] ?? 0)
export const workshopCost = (save: Save, item: WorkshopDef): number => Math.round((item.cost * item.costGrowth ** workshopLevel(save, item)) / 5) * 5
export const canBuy = (save: Save, item: WorkshopDef): boolean => workshopLevel(save, item) < item.max && save.scrap >= workshopCost(save, item)
export const buy = (save: Save, item: WorkshopDef): void => {
  if (!canBuy(save, item)) return
  save.scrap -= workshopCost(save, item)
  save.workshop[item.id] = workshopLevel(save, item) + 1
}

export const chipLevel = (save: Save, chip: ChipDef): number => COPIES_FOR_LEVEL.filter((copies) => (save.chips[chip.id] ?? 0) >= copies).length
export const copiesToNextLevel = (save: Save, chip: ChipDef): number => {
  const next = COPIES_FOR_LEVEL[chipLevel(save, chip)]
  return next === undefined ? 0 : next - (save.chips[chip.id] ?? 0)
}
export const equippedChips = (save: Save): ChipDef[] => save.equipped.slice(0, slotCount(save)).map((id) => CHIP_BY_ID.get(id)!)
export const toggleChip = (save: Save, chip: ChipDef): void => {
  const active = equippedChips(save).map((entry) => entry.id)
  if (active.includes(chip.id)) save.equipped = active.filter((id) => id !== chip.id)
  else if (chipLevel(save, chip) > 0 && active.length < slotCount(save)) save.equipped = [...active, chip.id]
}
export const chipValue = (effect: ChipDef['effects'][number], level: number): number => effect.base + effect.perLevel * (level - 1)

export const loadoutFor = (save: Save, threat: number): Loadout => {
  const chips = equippedChips(save)
  const workshop = WORKSHOP.map((item): Effect => ({ ...item.effect, value: item.effect.value * workshopLevel(save, item) }))
  const chipEffects = chips.flatMap((chip) =>
    chip.effects.map((effect): Effect => {
      const value = chipValue(effect, chipLevel(save, chip))
      return { stat: effect.stat, op: effect.op, value: effect.op === 'multiply' ? 1 + value : value }
    }),
  )
  return { threat, effects: [...workshop, ...chipEffects], grants: chips.flatMap((chip) => (chip.grants ? [chip.grants] : [])) }
}

export interface Haul {
  bankedWaves: number
  scrap: number
  chips: { id: string; level: number; leveled: boolean }[]
  medal: boolean
  openedStages: string[]
  openedSlot: boolean
}

export const emptyHaul = (): Haul => ({ bankedWaves: 0, scrap: 0, chips: [], medal: false, openedStages: [], openedSlot: false })

const stageBonus = (world: World): number => (1 + 0.35 * STAGES.indexOf(world.stage)) * (1 + 0.25 * world.threat)

const earnScrap = (save: Save, haul: Haul, amount: number): void => {
  const earned = Math.round(amount)
  save.scrap += earned
  haul.scrap += earned
}

const findChip = (save: Save, haul: Haul, roll: () => number): void => {
  const mostCopies = COPIES_FOR_LEVEL[COPIES_FOR_LEVEL.length - 1]!
  const pool = CHIPS.filter((chip) => (save.chips[chip.id] ?? 0) < mostCopies)
  if (pool.length === 0) {
    earnScrap(save, haul, MAXED_CHIP_SCRAP)
    return
  }
  const chip = pool[Math.floor(roll() * pool.length)]!
  const before = chipLevel(save, chip)
  save.chips[chip.id] = (save.chips[chip.id] ?? 0) + 1
  const level = chipLevel(save, chip)
  haul.chips.push({ id: chip.id, level, leveled: level > before })
}

export const bankProgress = (save: Save, haul: Haul, world: World, roll: () => number): boolean => {
  const cleared = world.phase === 'won' ? world.stage.waves.length : Math.max(0, world.wave - 1)
  if (cleared <= haul.bankedWaves) return false
  for (let wave = haul.bankedWaves + 1; wave <= cleared; wave++) {
    earnScrap(save, haul, (2 + wave * 0.5) * stageBonus(world) * world.stats.scrapGain)
    if (CHIP_WAVES.includes(wave)) findChip(save, haul, roll)
  }
  haul.bankedWaves = cleared
  save.bestWave[world.stage.id] = Math.max(save.bestWave[world.stage.id] ?? 0, cleared)
  if (world.phase !== 'won') return true
  for (let index = 0; index < CHIPS_ON_WIN; index++) findChip(save, haul, roll)
  if (medalsOn(save, world.stage) !== world.threat) return true
  const openBefore = STAGES.filter((stage) => isStageOpen(save, stage))
  const slotsBefore = slotCount(save)
  save.medals[world.stage.id] = world.threat + 1
  save.threat = Math.min(THREAT_LEVELS - 1, world.threat + 1)
  haul.medal = true
  haul.openedStages = STAGES.filter((stage) => isStageOpen(save, stage) && !openBefore.includes(stage)).map((stage) => stage.name)
  haul.openedSlot = slotCount(save) > slotsBefore
  earnScrap(save, haul, MEDAL_SCRAP * stageBonus(world))
  return true
}

export const nextGoal = (save: Save): string => {
  const medals = totalMedals(save)
  if (medals === MEDAL_COUNT) return 'Every medal earned. The wall is yours.'
  if (medals === 0) return 'Win The Breach to earn your first medal and open Ashfields.'
  const stage = STAGES.find((entry) => entry.medalsNeeded > medals)
  const slot = MEDALS_FOR_SLOT.find((needed) => needed > medals)
  const goals = [
    ...(stage ? [{ needed: stage.medalsNeeded, text: `open ${stage.name}` }] : []),
    ...(slot === undefined ? [] : [{ needed: slot, text: 'open another chip slot' }]),
  ].sort((a, b) => a.needed - b.needed)
  const next = goals[0]
  if (!next) return `${MEDAL_COUNT - medals} medals left to earn.`
  const missing = next.needed - medals
  return `${missing} more ${missing === 1 ? 'medal' : 'medals'} to ${next.text}.`
}
