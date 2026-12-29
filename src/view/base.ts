import { CHIPS, CHIP_BY_ID } from '../content/chips.ts'
import { SKILLS } from '../content/skills.ts'
import { STAGES, STAGE_BY_ID, THREAT_LEVELS } from '../content/stages.ts'
import type { ChipDef, StageDef } from '../content/types.ts'
import { WORKSHOP } from '../content/workshop.ts'
import {
  MEDAL_COUNT, buy, canBuy, chipLevel, chipValue, copiesToNextLevel, equippedChips, isStageOpen, isThreatOpen,
  medalsOn, nextGoal, slotCount, toggleChip, totalMedals, workshopCost, workshopLevel,
} from '../meta/progress.ts'
import type { Save } from '../meta/save.ts'
import { action, element, type Child } from './dom.ts'
import { saveFromCode, saveToCode } from './storage.ts'

export const SOURCE_URL = 'https://github.com/tannerbroberts/coreward'

export interface BaseActions {
  onStart: () => void
  onWorkshop: () => void
  onChips: () => void
  onEnemies: () => void
  onBackup: () => void
  onBase: () => void
  onChange: () => void
  onRestore: (save: Save) => void
}

export const affordableCount = (save: Save): number => WORKSHOP.filter((item) => canBuy(save, item)).length

const purse = (save: Save): HTMLElement =>
  element('p', 'purse', element('strong', '', save.scrap.toLocaleString()), ' scrap', element('span', 'gap'), element('strong', '', `${totalMedals(save)}`), ` of ${MEDAL_COUNT} medals`)

const threatButton = (save: Save, stage: StageDef, threat: number, onChange: () => void): HTMLElement => {
  const isWon = threat < medalsOn(save, stage)
  const button = element('button', 'threat', element('span', '', `Threat ${threat}`), element('span', 'medal', isWon ? 'Won' : isThreatOpen(save, stage, threat) ? 'Open' : 'Locked')) as HTMLButtonElement
  button.type = 'button'
  button.disabled = !isThreatOpen(save, stage, threat)
  button.classList.toggle('won', isWon)
  button.setAttribute('aria-pressed', String(save.threat === threat))
  button.addEventListener('click', () => {
    save.threat = threat
    onChange()
  })
  return button
}

const stageRow = (save: Save, stage: StageDef, onChange: () => void): HTMLElement => {
  const isOpen = isStageOpen(save, stage)
  const isChosen = save.stage === stage.id
  const missing = stage.medalsNeeded - totalMedals(save)
  const best = save.bestWave[stage.id] ?? 0
  const status = isOpen ? `${medalsOn(save, stage)} of ${THREAT_LEVELS} medals` : `Needs ${missing} more ${missing === 1 ? 'medal' : 'medals'}`
  const pick = element('button', 'stage-pick', element('strong', '', stage.name), element('span', 'quiet', status)) as HTMLButtonElement
  pick.type = 'button'
  pick.disabled = !isOpen
  pick.setAttribute('aria-pressed', String(isChosen))
  pick.addEventListener('click', () => {
    save.stage = stage.id
    save.threat = Math.min(THREAT_LEVELS - 1, medalsOn(save, stage))
    onChange()
  })
  const row = element('div', isChosen ? 'stage chosen' : 'stage', pick)
  if (!isChosen) return row
  row.append(
    element('p', 'quiet', best > 0 ? `${stage.note} Most waves cleared: ${best} of ${stage.waves.length}.` : stage.note),
    element('div', 'threats', ...Array.from({ length: THREAT_LEVELS }, (_, threat) => threatButton(save, stage, threat, onChange))),
  )
  return row
}

const footer = (): HTMLElement => {
  const source = element('a', '', 'Source code') as HTMLAnchorElement
  source.href = SOURCE_URL
  source.target = '_blank'
  source.rel = 'noopener'
  return element('p', 'quiet', 'Free software under the AGPL. No ads, purchases or accounts. ', source)
}

export const basePanel = (save: Save, actions: BaseActions): Child[] => {
  const buyable = affordableCount(save)
  const emptySlots = Math.min(slotCount(save), CHIPS.filter((chip) => chipLevel(save, chip) > 0).length) - equippedChips(save).length
  const stage = STAGE_BY_ID.get(save.stage)!
  if (save.runs === 0) {
    return [
      element('h1', '', 'Coreward'),
      element('p', '', 'Hold the wall for 20 waves. Your weapons fire on their own. You choose what they become.'),
      element('p', '', "An enemy's center shows the damage type that hurts it most. Its outline shows the type it resists."),
      element('p', '', 'Every wave you clear earns scrap for permanent upgrades, even if the wall falls.'),
      element('p', 'quiet', 'Press and hold anywhere to aim the Railgun and Mortar yourself.'),
      element('div', 'row', action('Start', actions.onStart, true), action('Enemies', actions.onEnemies), action('Backup', actions.onBackup)),
      footer(),
    ]
  }
  return [
    element('h1', 'small', 'Coreward'),
    purse(save),
    element('p', '', nextGoal(save)),
    element('div', 'stages', ...STAGES.map((entry) => stageRow(save, entry, actions.onChange))),
    element('div', 'row', action(`Start ${stage.name}`, actions.onStart, true)),
    element('div', 'row',
      action(buyable > 0 ? `Workshop (${buyable} to buy)` : 'Workshop', actions.onWorkshop),
      action(emptySlots > 0 ? `Chips (${emptySlots} to equip)` : 'Chips', actions.onChips),
      action('Enemies', actions.onEnemies),
      action('Backup', actions.onBackup),
    ),
    footer(),
  ]
}

export const workshopPanel = (save: Save, actions: BaseActions): Child[] => [
  element('h2', '', 'Workshop'),
  purse(save),
  element('p', 'quiet', 'These upgrades are permanent and apply to every run.'),
  element('div', 'items', ...WORKSHOP.map((item) => {
    const level = workshopLevel(save, item)
    const isDone = level === item.max
    const purchase = action(isDone ? 'Done' : `${workshopCost(save, item)} scrap`, () => {
      buy(save, item)
      actions.onChange()
    }, canBuy(save, item))
    purchase.disabled = !canBuy(save, item)
    purchase.setAttribute('aria-label', isDone ? `${item.name}, done` : `Buy ${item.name} for ${workshopCost(save, item)} scrap`)
    return element('div', 'item', element('div', '', element('strong', '', item.name), element('span', 'quiet', ` ${level} of ${item.max}`), element('div', '', item.text)), purchase)
  })),
  element('div', 'row', action('Base', actions.onBase, affordableCount(save) === 0)),
]

const signed = (value: number): string => `${value < 0 ? '-' : '+'}${Math.abs(value)}`
const describeChip = (chip: ChipDef, level: number): string => {
  const start = chip.grants ? [`Start with the ${SKILLS[chip.grants].name}`] : []
  const effects = chip.effects.flatMap((effect) => {
    const value = chipValue(effect, level)
    if (value === 0) return []
    return [`${effect.label} ${effect.format === 'percent' ? `${signed(Math.round(value * 100))}%` : signed(Math.round(value * 100) / 100)}`]
  })
  return [...start, ...effects].join('. ')
}

const chipRow = (save: Save, chip: ChipDef, actions: BaseActions): HTMLElement => {
  const level = chipLevel(save, chip)
  const isEquipped = equippedChips(save).includes(chip)
  const copies = copiesToNextLevel(save, chip)
  const progress = copies === 0 ? 'highest level' : `${copies} more ${copies === 1 ? 'copy' : 'copies'} to level ${level + 1}`
  const toggle = action(isEquipped ? 'Remove' : 'Equip', () => {
    toggleChip(save, chip)
    actions.onChange()
  })
  toggle.disabled = !isEquipped && equippedChips(save).length >= slotCount(save)
  toggle.setAttribute('aria-label', `${isEquipped ? 'Remove' : 'Equip'} ${chip.name}`)
  return element('div', isEquipped ? 'item chosen' : 'item', element('div', '', element('strong', '', chip.name), element('span', 'quiet', ` Level ${level}, ${progress}`), element('div', '', describeChip(chip, level))), toggle)
}

export const chipsPanel = (save: Save, actions: BaseActions): Child[] => {
  const found = CHIPS.filter((chip) => chipLevel(save, chip) > 0)
  const equipped = equippedChips(save).map((chip) => CHIP_BY_ID.get(chip.id)!)
  return [
    element('h2', '', 'Chips'),
    element('p', '', `${equipped.length} of ${slotCount(save)} slots used. ${found.length} of ${CHIPS.length} chips found.`),
    element('p', 'quiet', 'Clear wave 10 and wave 15 for a chip each. Win for two more. Extra copies raise a chip\'s level.'),
    element('div', 'items', ...found.map((chip) => chipRow(save, chip, actions))),
    element('div', 'row', action('Base', actions.onBase, true)),
  ]
}

export const backupPanel = (save: Save, actions: BaseActions): Child[] => {
  const code = element('textarea') as HTMLTextAreaElement
  code.id = 'save-code'
  code.rows = 5
  code.spellcheck = false
  code.value = saveToCode(save)
  const label = element('label', '', 'Save code') as HTMLLabelElement
  label.htmlFor = code.id
  const message = element('p', 'quiet', 'Restoring replaces the progress on this device.')
  message.setAttribute('role', 'status')
  let pending: Save | null = null
  const copy = action('Copy', () => {
    navigator.clipboard.writeText(saveToCode(save)).then(() => { message.textContent = 'Copied.' }, () => {
      code.value = saveToCode(save)
      code.select()
      message.textContent = 'Copy the selected text.'
    })
  }, true)
  const restore = action('Restore', () => {
    if (pending) {
      actions.onRestore(pending)
      return
    }
    pending = saveFromCode(code.value)
    message.textContent = pending
      ? `This code has ${totalMedals(pending)} medals and ${pending.scrap} scrap. It will replace your ${totalMedals(save)} medals and ${save.scrap} scrap.`
      : 'That is not a complete Coreward save code. Paste the whole code and try again.'
    if (pending) restore.textContent = 'Replace my progress'
  })
  code.addEventListener('input', () => {
    pending = null
    restore.textContent = 'Restore'
  })
  return [
    element('h2', '', 'Backup'),
    element('p', '', 'Progress is stored only in this browser. Copy this code to keep it safe, or paste one from another device.'),
    label, code, message,
    element('div', 'row', copy, restore, action('Base', actions.onBase)),
  ]
}
