import type { WorkshopDef } from './types.ts'

export const WORKSHOP: WorkshopDef[] = [
  { id: 'firepower', name: 'Firepower', text: 'All damage +5%', max: 10, cost: 45, costGrowth: 1.42, effect: { stat: 'damage', op: 'add', value: 0.05 } },
  { id: 'masonry', name: 'Masonry', text: 'Wall strength +10', max: 8, cost: 40, costGrowth: 1.4, effect: { stat: 'hullMax', op: 'add', value: 10 } },
  { id: 'night-shift', name: 'Night Shift', text: 'Repair 2 wall strength after every wave', max: 5, cost: 60, costGrowth: 1.55, effect: { stat: 'waveRepair', op: 'add', value: 2 } },
  { id: 'optics', name: 'Optics', text: 'Critical hit chance +2%', max: 6, cost: 60, costGrowth: 1.5, effect: { stat: 'critChance', op: 'add', value: 0.02 } },
  { id: 'field-notes', name: 'Field Notes', text: 'Level up faster: experience +5%', max: 5, cost: 90, costGrowth: 1.6, effect: { stat: 'xpGain', op: 'add', value: 0.05 } },
  { id: 'salvage', name: 'Salvage', text: 'Scrap earned +10%', max: 5, cost: 75, costGrowth: 1.6, effect: { stat: 'scrapGain', op: 'add', value: 0.1 } },
  { id: 'second-opinion', name: 'Second Opinion', text: 'One more reroll each run', max: 3, cost: 90, costGrowth: 2.2, effect: { stat: 'rerolls', op: 'add', value: 1 } },
  { id: 'head-start', name: 'Head Start', text: 'Choose one more upgrade before wave 1', max: 3, cost: 180, costGrowth: 2.6, effect: { stat: 'openingDrafts', op: 'add', value: 1 } },
]
