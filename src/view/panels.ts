import { CARD_BY_ID } from '../content/cards.ts'
import { CHIP_BY_ID } from '../content/chips.ts'
import { ENEMIES } from '../content/enemies.ts'
import { DAMAGE_TYPES, SKILLS, SKILL_IDS } from '../content/skills.ts'
import type { CardDef, DamageType } from '../content/types.ts'
import { nextGoal, type Haul } from '../meta/progress.ts'
import type { Save } from '../meta/save.ts'
import type { World } from '../sim/world.ts'
import { affordableCount } from './base.ts'
import { action, element, type Child } from './dom.ts'

export const typeLabel = (type: DamageType): HTMLElement => {
  const label = element('span', 'type', DAMAGE_TYPES[type].name)
  label.style.setProperty('--type', DAMAGE_TYPES[type].color)
  return label
}

const typeList = (types: DamageType[]): Child[] =>
  types.length === 0 ? ['None'] : types.flatMap((type, index) => (index === 0 ? [typeLabel(type)] : [', ', typeLabel(type)]))

export const formatTime = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

const cardKind = (card: CardDef): string => {
  if (card.combines) return `Combo: ${card.combines.map((skill) => SKILLS[skill].name).join(' + ')}`
  return card.group === 'core' || card.group === 'combo' ? 'Core' : SKILLS[card.group].name
}

const cardColor = (card: CardDef): string | null => {
  if (card.group === 'combo') return '#f2c14e'
  return card.group === 'core' ? null : DAMAGE_TYPES[SKILLS[card.group].type].color
}

const cardButton = (world: World, id: string, index: number, onPick: (id: string) => void): HTMLElement => {
  const card = CARD_BY_ID.get(id)!
  const owned = world.owned[id] ?? 0
  const count = card.max > 1 && card.max < 99 ? ` (${owned + 1} of ${card.max})` : ''
  const button = element('button', 'card', element('span', 'kind', cardKind(card)), element('strong', '', `${index + 1}. ${card.name}${count}`), element('span', '', card.text))
  const color = cardColor(card)
  if (color) button.style.setProperty('--type', color)
  button.addEventListener('click', () => onPick(id))
  return button
}

export const guidePanel = (onBack: () => void): Child[] => {
  const table = element('table', '', element('tr', '', element('th', '', 'Enemy'), element('th', '', 'Weak to'), element('th', '', 'Resists')))
  for (const def of Object.values(ENEMIES)) {
    def.phases.forEach((phase, index) => {
      const name = index === 0 ? [element('strong', '', def.name), element('div', 'quiet', def.text)] : [element('span', 'quiet', `${def.name}, stage ${index + 1}`)]
      table.append(element('tr', '', element('td', '', ...name), element('td', '', ...typeList(phase.weak)), element('td', '', ...typeList(phase.resist))))
    })
  }
  return [element('h2', '', 'Enemies'), element('p', '', 'Weak: 60% more damage. Resists: half damage.'), table, element('div', 'row', action('Back', onBack, true))]
}

export const draftPanel = (world: World, onPick: (id: string) => void, onReroll: () => void): Child[] => {
  const reroll = action(`Reroll (${world.rerolls} left)`, onReroll)
  reroll.disabled = world.rerolls === 0
  return [
    element('h2', '', 'Choose an upgrade'),
    ...world.offer.map((id, index) => cardButton(world, id, index, onPick)),
    element('div', 'row', reroll),
  ]
}

const buildList = (world: World): HTMLElement => {
  const names = Object.entries(world.owned).map(([id, count]) => `${CARD_BY_ID.get(id)!.name}${count > 1 ? ` x${count}` : ''}`)
  return element('p', 'quiet', names.length > 0 ? names.join(', ') : 'No upgrades yet.')
}

export const pausePanel = (world: World, onResume: () => void, onGuide: () => void, onQuit: () => void): Child[] => [
  element('h2', '', 'Paused'),
  element('h3', '', 'Upgrades this run'),
  buildList(world),
  element('p', 'quiet', 'Rewards for waves you have cleared are already saved.'),
  element('div', 'row', action('Resume', onResume, true), action('Enemies', onGuide), action('End run', onQuit)),
]

const damageTable = (world: World): HTMLElement => {
  const total = Math.max(1, Object.values(world.damageDealt).reduce((sum, value) => sum + value, 0))
  const table = element('table', '', element('tr', '', element('th', '', 'Weapon'), element('th', '', 'Damage'), element('th', '', 'Share')))
  for (const skill of [...SKILL_IDS].sort((a, b) => world.damageDealt[b] - world.damageDealt[a])) {
    if (world.damageDealt[skill] === 0) continue
    table.append(element('tr', '', element('td', '', SKILLS[skill].name), element('td', '', Math.round(world.damageDealt[skill]).toLocaleString()), element('td', '', `${Math.round((world.damageDealt[skill] / total) * 100)}%`)))
  }
  return table
}

const chipNews = (chip: Haul['chips'][number]): string => {
  if (!chip.leveled) return ' chip: 1 more copy'
  return chip.level === 1 ? ': new chip' : ` chip: now level ${chip.level}`
}

const haulList = (haul: Haul): HTMLElement => {
  const list = element('ul', 'haul', element('li', '', element('strong', '', `+${haul.scrap} scrap`)))
  if (haul.medal) list.append(element('li', 'gold', element('strong', '', 'New medal')))
  for (const chip of haul.chips) list.append(element('li', '', element('strong', '', CHIP_BY_ID.get(chip.id)!.name), chipNews(chip)))
  for (const stage of haul.openedStages) list.append(element('li', 'gold', element('strong', '', `${stage} is open`)))
  if (haul.openedSlot) list.append(element('li', 'gold', element('strong', '', 'New chip slot')))
  return list
}

export interface ResultActions { onBase: () => void; onAgain: () => void; onWorkshop: () => void; onShare: (button: HTMLButtonElement) => void }

export const resultPanel = (world: World, haul: Haul, save: Save, actions: ResultActions): Child[] => {
  const share = action('Copy seed link', () => actions.onShare(share))
  const buyable = affordableCount(save)
  return [
    element('h2', '', world.phase === 'won' ? 'The wall held' : `The wall fell on wave ${Math.max(1, world.wave)}`),
    haulList(haul),
    element('p', '', nextGoal(save)),
    element('div', 'row', action(save.threat === world.threat ? 'Play again' : `Play threat ${save.threat}`, actions.onAgain, true), action(buyable > 0 ? `Workshop (${buyable} to buy)` : 'Workshop', actions.onWorkshop), action('Base', actions.onBase)),
    element('p', 'quiet', `${world.stage.name}, threat ${world.threat}. ${formatTime(world.time)} played, ${world.kills} enemies destroyed, level ${world.level}.`),
    damageTable(world),
    element('h3', '', 'Upgrades this run'),
    buildList(world),
    element('div', 'row', share),
  ]
}
