import { CARDS, CARD_BY_ID, COMBO_CARDS_NEEDED } from '../content/cards.ts'
import type { CardDef, SkillId } from '../content/types.ts'
import { nextRandom } from './rng.ts'
import type { World } from './world.ts'

const OFFER_SIZE = 3

export const cardsInGroup = (world: World, skill: SkillId): number =>
  CARDS.reduce((total, card) => total + (card.group === skill ? (world.owned[card.id] ?? 0) : 0), 0)

const isAvailable = (world: World, card: CardDef): boolean => {
  if ((world.owned[card.id] ?? 0) >= card.max) return false
  if (card.combines) return card.combines.every((skill) => cardsInGroup(world, skill) >= COMBO_CARDS_NEEDED)
  if (card.group === 'core' || card.group === 'combo' || card.unlocks) return true
  return world.stats[`${card.group}Owned`] > 0
}

const drawCard = (world: World, pool: CardDef[]): CardDef => {
  const total = pool.reduce((sum, card) => sum + card.weight, 0)
  let roll = nextRandom(world.rng.draft) * total
  for (const card of pool) {
    roll -= card.weight
    if (roll <= 0) return card
  }
  return pool[pool.length - 1]!
}

const dealOffer = (world: World): void => {
  const pool = CARDS.filter((card) => isAvailable(world, card))
  const offer: CardDef[] = []
  const take = (candidates: CardDef[]): void => {
    const card = drawCard(world, candidates)
    offer.push(card)
    pool.splice(pool.indexOf(card), 1)
  }
  const isFirstDraft = Object.keys(world.owned).length === 0
  if (isFirstDraft) take(pool.filter((card) => card.unlocks))
  while (offer.length < OFFER_SIZE && pool.length > 0) take(pool)
  world.offer = offer.map((card) => card.id)
}

export const openDraft = (world: World): void => {
  world.phase = 'draft'
  dealOffer(world)
}

export const rerollDraft = (world: World): void => {
  if (world.phase !== 'draft' || world.rerolls <= 0) return
  world.rerolls -= 1
  dealOffer(world)
}

export const pickCard = (world: World, id: string): void => {
  if (world.phase !== 'draft' || !world.offer.includes(id)) return
  const card = CARD_BY_ID.get(id)!
  world.owned[id] = (world.owned[id] ?? 0) + 1
  for (const effect of card.effects) {
    if (effect.stat === 'repair') world.hull = Math.min(world.stats.hullMax, world.hull + effect.value)
    else if (effect.op === 'add') world.stats[effect.stat] += effect.value
    else world.stats[effect.stat] *= effect.value
  }
  world.draftsOwed -= 1
  world.offer = []
  if (world.draftsOwed > 0) openDraft(world)
  else world.phase = 'playing'
}
