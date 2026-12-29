import type { Affinity, DamageType, Effect, EnemyDef, EnemyId, SkillId, StageDef, Stats } from '../content/types.ts'
import { SKILLS, STARTING_STATS } from '../content/skills.ts'
import { applyEffects } from './effects.ts'
import { createRng, type Rng } from './rng.ts'

export const ARENA = { width: 540, height: 960, entryY: 84, wallY: 800, guardianX: 270, guardianY: 868 }
export const STEP = 1 / 60

export interface Enemy {
  id: number
  def: EnemyDef
  x: number
  y: number
  hp: number
  maxHp: number
  damage: number
  affinity: Affinity
  attackTimer: number
  summonTimer: number
  healTimer: number
  burn: number
  burnTime: number
  stunTime: number
  hitFlash: number
  drift: number
}

export interface Slug {
  x: number
  y: number
  vx: number
  vy: number
  pierce: number
  hit: number[]
}

export interface Shell {
  fromX: number
  fromY: number
  x: number
  y: number
  age: number
  flight: number
}

export interface Well {
  x: number
  y: number
  radius: number
  age: number
  duration: number
  tick: number
  arcTick: number
}

export type WorldEvent =
  | { kind: 'hit'; x: number; y: number; amount: number; type: DamageType; crit: boolean; weak: boolean }
  | { kind: 'kill'; x: number; y: number; radius: number; boss: boolean; color: DamageType | null }
  | { kind: 'arc'; points: { x: number; y: number }[] }
  | { kind: 'blast'; x: number; y: number; radius: number }
  | { kind: 'shot'; angle: number }
  | { kind: 'wallHit'; x: number; fromY: number; ranged: boolean }
  | { kind: 'well' }
  | { kind: 'wave'; wave: number; boss: boolean }
  | { kind: 'heal'; x: number; y: number; radius: number }
  | { kind: 'phase'; x: number; y: number }

export type Phase = 'playing' | 'draft' | 'won' | 'lost'

export interface PendingSpawn {
  at: number
  enemy: EnemyId
}

export interface World {
  seed: number
  stage: StageDef
  threat: number
  phase: Phase
  time: number
  wave: number
  waveTime: number
  pending: PendingSpawn[]
  nextEnemyId: number
  enemies: Enemy[]
  slugs: Slug[]
  shells: Shell[]
  wells: Well[]
  stats: Stats
  hull: number
  xp: number
  level: number
  draftsOwed: number
  draftsTaken: number
  offer: string[]
  rerolls: number
  owned: Record<string, number>
  cooldowns: Record<SkillId, number>
  slugHits: number
  damageDealt: Record<SkillId, number>
  kills: number
  aim: { x: number; y: number } | null
  events: WorldEvent[]
  rng: { spawn: Rng; combat: Rng; draft: Rng }
}

export const xpForLevel = (level: number): number => 6 + level * 2.2

export interface Loadout {
  threat: number
  effects: Effect[]
  grants: SkillId[]
}

export const EMPTY_LOADOUT: Loadout = { threat: 0, effects: [], grants: [] }

export const createWorld = (seed: number, stage: StageDef, loadout: Loadout = EMPTY_LOADOUT): World => {
  const world: World = {
    seed,
    stage,
    threat: loadout.threat,
    phase: 'playing',
    time: 0,
    wave: 0,
    waveTime: 0,
    pending: [],
    nextEnemyId: 1,
    enemies: [],
    slugs: [],
    shells: [],
    wells: [],
    stats: { ...STARTING_STATS },
    hull: 0,
    xp: 0,
    level: 1,
    draftsOwed: 0,
    draftsTaken: 0,
    offer: [],
    rerolls: 0,
    owned: {},
    cooldowns: { railgun: 0.4, mortar: 0.5, coil: 0.5, well: 0.5 },
    slugHits: 0,
    damageDealt: { railgun: 0, mortar: 0, coil: 0, well: 0 },
    kills: 0,
    aim: null,
    events: [],
    rng: { spawn: createRng(seed, 0), combat: createRng(seed, 1), draft: createRng(seed, 2) },
  }
  for (const skill of loadout.grants) {
    if (!(skill in SKILLS) || world.stats[`${skill}Owned`] > 0) continue
    world.stats[`${skill}Owned`] = 1
    world.owned[`${skill}-unlock`] = 1
  }
  applyEffects(world, loadout.effects)
  world.hull = world.stats.hullMax
  world.rerolls = world.stats.rerolls
  world.draftsOwed = world.stats.openingDrafts
  return world
}
