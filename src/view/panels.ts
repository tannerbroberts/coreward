import { CARD_BY_ID } from '../content/cards.ts'
import { ENEMIES } from '../content/enemies.ts'
import { DAMAGE_TYPES, SKILLS, SKILL_IDS } from '../content/skills.ts'
import type { CardDef, DamageType } from '../content/types.ts'
import type { World } from '../sim/world.ts'

export const SOURCE_URL = 'https://github.com/tannerbroberts/coreward'

type Child = Node | string

export const element = (tag: string, className = '', ...children: Child[]): HTMLElement => {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.append(...children)
  return node
}

export const action = (label: string, onPress: () => void, primary = false): HTMLButtonElement => {
  const button = element('button', primary ? 'action primary' : 'action', label) as HTMLButtonElement
  button.type = 'button'
  button.addEventListener('click', onPress)
  return button
}

const typeLabel = (type: DamageType): HTMLElement => {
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

export const titlePanel = (best: string | null, onStart: () => void, onGuide: () => void): Child[] => {
  const source = element('a', '', 'Source code') as HTMLAnchorElement
  source.href = SOURCE_URL
  source.target = '_blank'
  source.rel = 'noopener'
  return [
    element('h1', '', 'Coreward'),
    element('p', '', 'Hold the wall for 20 waves. Your weapons fire on their own. You choose what they become.'),
    element('p', '', "An enemy's center shows the damage type that hurts it most. Its outline shows the type it resists."),
    element('div', 'types', ...(Object.keys(DAMAGE_TYPES) as DamageType[]).map(typeLabel)),
    element('p', 'quiet', 'Press and hold anywhere to aim the Railgun and Mortar yourself.'),
    element('div', 'row', action('Start', onStart, true), action('Enemies', onGuide)),
    ...(best ? [element('p', 'quiet', best)] : []),
    element('p', 'quiet', 'Free software under the AGPL. No ads, purchases or accounts. ', source),
  ]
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
  element('h3', '', 'Your upgrades'),
  buildList(world),
  element('div', 'row', action('Resume', onResume, true), action('Enemies', onGuide), action('End run', onQuit)),
]

export const resultPanel = (world: World, onAgain: () => void, onSameSeed: () => void, onShare: (button: HTMLButtonElement) => void): Child[] => {
  const total = Math.max(1, Object.values(world.damageDealt).reduce((sum, value) => sum + value, 0))
  const table = element('table', '', element('tr', '', element('th', '', 'Weapon'), element('th', '', 'Damage'), element('th', '', 'Share')))
  for (const skill of [...SKILL_IDS].sort((a, b) => world.damageDealt[b] - world.damageDealt[a])) {
    if (world.damageDealt[skill] === 0) continue
    table.append(element('tr', '', element('td', '', SKILLS[skill].name), element('td', '', Math.round(world.damageDealt[skill]).toLocaleString()), element('td', '', `${Math.round((world.damageDealt[skill] / total) * 100)}%`)))
  }
  const share = action('Copy seed link', () => onShare(share))
  return [
    element('h2', '', world.phase === 'won' ? 'The wall held' : `The wall fell on wave ${world.wave}`),
    element('p', '', `${formatTime(world.time)} played, ${world.kills} enemies destroyed, level ${world.level}.`),
    table,
    element('h3', '', 'Your upgrades'),
    buildList(world),
    element('div', 'row', action('New run', onAgain, true), action('Retry this seed', onSameSeed), share),
  ]
}
