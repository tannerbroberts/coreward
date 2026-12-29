import type { DamageType, SkillId, Stats } from './types.ts'

export const SKILLS: Record<SkillId, { name: string; type: DamageType }> = {
  railgun: { name: 'Railgun', type: 'kinetic' },
  mortar: { name: 'Ember Mortar', type: 'heat' },
  coil: { name: 'Arc Coil', type: 'volt' },
  well: { name: 'Gravity Well', type: 'gravity' },
}

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[]

export const DAMAGE_TYPES: Record<DamageType, { name: string; color: string }> = {
  kinetic: { name: 'Kinetic', color: '#f2e3b3' },
  heat: { name: 'Heat', color: '#ff7a45' },
  volt: { name: 'Volt', color: '#5fd4f5' },
  gravity: { name: 'Gravity', color: '#b48bff' },
}

export const STARTING_STATS: Stats = {
  damage: 1,
  critChance: 0.05,
  critMultiplier: 2,
  hullMax: 100,
  hullRegen: 0,
  railgunOwned: 1,
  railgunDamage: 10,
  railgunRate: 2.6,
  railgunBarrels: 1,
  railgunPierce: 0,
  railgunKnockback: 3,
  mortarOwned: 0,
  mortarDamage: 26,
  mortarRate: 0.42,
  mortarRadius: 62,
  mortarBurn: 5,
  mortarShells: 1,
  coilOwned: 0,
  coilDamage: 15,
  coilRate: 0.8,
  coilChains: 4,
  coilStun: 0,
  wellOwned: 0,
  wellDamage: 17,
  wellRate: 0.19,
  wellRadius: 78,
  wellDuration: 3,
  wellPull: 42,
  weakMultiplier: 1.6,
  bossDamage: 1,
  killRepair: 0,
  waveRepair: 0,
  xpGain: 1,
  scrapGain: 1,
  rerolls: 3,
  openingDrafts: 0,
  plasmaSlugs: 0,
  conductor: 0,
  firestorm: 0,
  stormwell: 0,
}
