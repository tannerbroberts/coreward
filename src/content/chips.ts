import type { ChipDef } from './types.ts'

export const CHIPS: ChipDef[] = [
  { id: 'tungsten', name: 'Tungsten Core', effects: [{ stat: 'railgunDamage', op: 'multiply', base: 0.15, perLevel: 0.08, label: 'Railgun damage', format: 'percent' }] },
  { id: 'phosphor', name: 'Phosphor Core', effects: [{ stat: 'mortarDamage', op: 'multiply', base: 0.15, perLevel: 0.08, label: 'Mortar damage', format: 'percent' }] },
  { id: 'tesla', name: 'Tesla Core', effects: [{ stat: 'coilDamage', op: 'multiply', base: 0.15, perLevel: 0.08, label: 'Coil damage', format: 'percent' }] },
  { id: 'neutron', name: 'Neutron Core', effects: [{ stat: 'wellDamage', op: 'multiply', base: 0.2, perLevel: 0.1, label: 'Well damage', format: 'percent' }] },
  { id: 'mortar-kit', name: 'Mortar Kit', grants: 'mortar', effects: [{ stat: 'mortarRate', op: 'multiply', base: 0, perLevel: 0.05, label: 'Mortar speed', format: 'percent' }] },
  { id: 'coil-kit', name: 'Coil Kit', grants: 'coil', effects: [{ stat: 'coilRate', op: 'multiply', base: 0, perLevel: 0.05, label: 'Coil speed', format: 'percent' }] },
  { id: 'well-kit', name: 'Well Kit', grants: 'well', effects: [{ stat: 'wellRate', op: 'multiply', base: 0, perLevel: 0.06, label: 'Well speed', format: 'percent' }] },
  { id: 'trophy', name: 'Trophy Hunter', effects: [{ stat: 'bossDamage', op: 'add', base: 0.2, perLevel: 0.1, label: 'Damage to bosses', format: 'percent' }] },
  { id: 'fault-finder', name: 'Fault Finder', effects: [{ stat: 'weakMultiplier', op: 'add', base: 0.15, perLevel: 0.08, label: 'Weakness bonus', format: 'percent' }] },
  { id: 'bulwark', name: 'Bulwark', effects: [{ stat: 'hullMax', op: 'add', base: 25, perLevel: 12, label: 'Wall strength', format: 'number' }] },
  { id: 'reclaimer', name: 'Reclaimer', effects: [{ stat: 'killRepair', op: 'add', base: 0.05, perLevel: 0.03, label: 'Wall repaired per kill', format: 'number' }] },
  { id: 'loaded-dice', name: 'Loaded Dice', effects: [{ stat: 'critChance', op: 'add', base: 0.05, perLevel: 0.02, label: 'Critical hit chance', format: 'percent' }, { stat: 'rerolls', op: 'add', base: 1, perLevel: 0, label: 'Rerolls', format: 'number' }] },
  { id: 'glass-engine', name: 'Glass Engine', effects: [{ stat: 'damage', op: 'multiply', base: 0.2, perLevel: 0.06, label: 'All damage', format: 'percent' }, { stat: 'hullMax', op: 'multiply', base: -0.4, perLevel: 0, label: 'Wall strength', format: 'percent' }] },
]

export const CHIP_BY_ID = new Map(CHIPS.map((chip) => [chip.id, chip]))
export const COPIES_FOR_LEVEL = [1, 2, 4, 7, 11]
export const MEDALS_FOR_SLOT = [0, 2, 5, 9, 14]
