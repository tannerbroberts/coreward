export type DamageType = 'kinetic' | 'heat' | 'volt' | 'gravity'
export type SkillId = 'railgun' | 'mortar' | 'coil' | 'well'
export type EnemyId = 'husk' | 'mite' | 'skitter' | 'plate' | 'wisp' | 'brood' | 'spitter' | 'mender' | 'warden' | 'leviathan'

export type StatKey =
  | 'damage' | 'critChance' | 'critMultiplier' | 'hullMax' | 'hullRegen'
  | 'railgunOwned' | 'railgunDamage' | 'railgunRate' | 'railgunBarrels' | 'railgunPierce' | 'railgunKnockback'
  | 'mortarOwned' | 'mortarDamage' | 'mortarRate' | 'mortarRadius' | 'mortarBurn' | 'mortarShells'
  | 'coilOwned' | 'coilDamage' | 'coilRate' | 'coilChains' | 'coilStun'
  | 'wellOwned' | 'wellDamage' | 'wellRate' | 'wellRadius' | 'wellDuration' | 'wellPull'
  | 'weakMultiplier' | 'bossDamage' | 'killRepair' | 'waveRepair'
  | 'xpGain' | 'scrapGain' | 'rerolls' | 'openingDrafts'
  | 'plasmaSlugs' | 'conductor' | 'firestorm' | 'stormwell'

export type Stats = Record<StatKey, number>

export interface Effect {
  stat: StatKey | 'repair'
  op: 'add' | 'multiply'
  value: number
}

export interface CardDef {
  id: string
  name: string
  text: string
  group: SkillId | 'core' | 'combo'
  max: number
  weight: number
  unlocks?: SkillId
  combines?: [SkillId, SkillId]
  effects: Effect[]
}

export interface Affinity {
  weak: DamageType[]
  resist: DamageType[]
}

export interface EnemyDef {
  id: EnemyId
  name: string
  text: string
  hp: number
  speed: number
  radius: number
  damage: number
  attackInterval: number
  range: number
  xp: number
  mass: number
  sides: number
  boss: boolean
  phases: Affinity[]
  splitsInto?: { enemy: EnemyId; count: number }
  summons?: { enemy: EnemyId; count: number; every: number }
  heals?: { radius: number; fraction: number; every: number }
}

export interface SpawnGroup {
  enemy: EnemyId
  count: number
  start: number
  gap: number
}

export interface StageDef {
  id: string
  name: string
  note: string
  medalsNeeded: number
  hpScale: number
  hpGrowth: number
  damageGrowth: number
  waves: SpawnGroup[][]
}

export interface WorkshopDef {
  id: string
  name: string
  text: string
  max: number
  cost: number
  costGrowth: number
  effect: Effect
}

export interface ChipDef {
  id: string
  name: string
  grants?: SkillId
  effects: { stat: StatKey; op: 'add' | 'multiply'; base: number; perLevel: number; label: string; format: 'percent' | 'number' }[]
}
