import type { CardDef } from './types.ts'

export const CARDS: CardDef[] = [
  { id: 'railgun-damage', name: 'Dense Slugs', text: 'Railgun damage +30%', group: 'railgun', max: 5, weight: 1, effects: [{ stat: 'railgunDamage', op: 'multiply', value: 1.3 }] },
  { id: 'railgun-rate', name: 'Fast Capacitors', text: 'Railgun fires 20% faster', group: 'railgun', max: 5, weight: 1, effects: [{ stat: 'railgunRate', op: 'multiply', value: 1.2 }] },
  { id: 'railgun-barrel', name: 'Extra Barrel', text: 'Railgun fires 1 more slug, each slug deals 15% less', group: 'railgun', max: 3, weight: 0.7, effects: [{ stat: 'railgunBarrels', op: 'add', value: 1 }, { stat: 'railgunDamage', op: 'multiply', value: 0.85 }] },
  { id: 'railgun-pierce', name: 'Needle Tips', text: 'Slugs pass through 1 more enemy', group: 'railgun', max: 3, weight: 0.8, effects: [{ stat: 'railgunPierce', op: 'add', value: 1 }] },
  { id: 'railgun-knockback', name: 'Heavy Recoil', text: 'Slugs push enemies back much harder', group: 'railgun', max: 2, weight: 0.6, effects: [{ stat: 'railgunKnockback', op: 'add', value: 5 }] },

  { id: 'mortar-unlock', name: 'Ember Mortar', text: 'New weapon: shells that burst over a crowd and leave it burning', group: 'mortar', max: 1, weight: 2, unlocks: 'mortar', effects: [{ stat: 'mortarOwned', op: 'add', value: 1 }] },
  { id: 'mortar-damage', name: 'White Phosphor', text: 'Mortar damage +35%', group: 'mortar', max: 5, weight: 1, effects: [{ stat: 'mortarDamage', op: 'multiply', value: 1.35 }] },
  { id: 'mortar-radius', name: 'Wide Burst', text: 'Mortar blast radius +20%', group: 'mortar', max: 3, weight: 0.8, effects: [{ stat: 'mortarRadius', op: 'multiply', value: 1.2 }] },
  { id: 'mortar-burn', name: 'Slow Burn', text: 'Burning deals 70% more damage', group: 'mortar', max: 4, weight: 0.8, effects: [{ stat: 'mortarBurn', op: 'multiply', value: 1.7 }] },
  { id: 'mortar-rate', name: 'Autoloader', text: 'Mortar fires 25% faster', group: 'mortar', max: 4, weight: 1, effects: [{ stat: 'mortarRate', op: 'multiply', value: 1.25 }] },
  { id: 'mortar-shells', name: 'Twin Shells', text: 'Mortar launches 1 more shell', group: 'mortar', max: 2, weight: 0.5, effects: [{ stat: 'mortarShells', op: 'add', value: 1 }] },

  { id: 'coil-unlock', name: 'Arc Coil', text: 'New weapon: lightning that jumps from enemy to enemy', group: 'coil', max: 1, weight: 2, unlocks: 'coil', effects: [{ stat: 'coilOwned', op: 'add', value: 1 }] },
  { id: 'coil-damage', name: 'High Voltage', text: 'Coil damage +35%', group: 'coil', max: 5, weight: 1, effects: [{ stat: 'coilDamage', op: 'multiply', value: 1.35 }] },
  { id: 'coil-chains', name: 'Long Arc', text: 'Lightning jumps to 2 more enemies', group: 'coil', max: 4, weight: 0.9, effects: [{ stat: 'coilChains', op: 'add', value: 2 }] },
  { id: 'coil-rate', name: 'Overclock', text: 'Coil fires 25% faster', group: 'coil', max: 4, weight: 1, effects: [{ stat: 'coilRate', op: 'multiply', value: 1.25 }] },
  { id: 'coil-stun', name: 'Paralysis', text: 'Lightning has 12% more chance to stun', group: 'coil', max: 3, weight: 0.7, effects: [{ stat: 'coilStun', op: 'add', value: 0.12 }] },

  { id: 'well-unlock', name: 'Gravity Well', text: 'New weapon: a well that drags enemies in and crushes them', group: 'well', max: 1, weight: 2, unlocks: 'well', effects: [{ stat: 'wellOwned', op: 'add', value: 1 }] },
  { id: 'well-damage', name: 'Tidal Force', text: 'Well damage +40%', group: 'well', max: 5, weight: 1, effects: [{ stat: 'wellDamage', op: 'multiply', value: 1.4 }] },
  { id: 'well-radius', name: 'Event Horizon', text: 'Well radius +20%', group: 'well', max: 3, weight: 0.8, effects: [{ stat: 'wellRadius', op: 'multiply', value: 1.2 }] },
  { id: 'well-duration', name: 'Stable Orbit', text: 'Wells last 1 second longer', group: 'well', max: 3, weight: 0.8, effects: [{ stat: 'wellDuration', op: 'add', value: 1 }] },
  { id: 'well-pull', name: 'Deep Pull', text: 'Wells pull 50% harder', group: 'well', max: 2, weight: 0.6, effects: [{ stat: 'wellPull', op: 'multiply', value: 1.5 }] },
  { id: 'well-rate', name: 'Quick Collapse', text: 'Wells open 25% more often', group: 'well', max: 4, weight: 1, effects: [{ stat: 'wellRate', op: 'multiply', value: 1.25 }] },

  { id: 'core-damage', name: 'Core Surge', text: 'All damage +12%', group: 'core', max: 5, weight: 0.8, effects: [{ stat: 'damage', op: 'multiply', value: 1.12 }] },
  { id: 'core-crit', name: 'Weak Points', text: 'Critical hit chance +8%', group: 'core', max: 4, weight: 0.7, effects: [{ stat: 'critChance', op: 'add', value: 0.08 }] },
  { id: 'core-crit-damage', name: 'Follow Through', text: 'Critical hits deal 60% more', group: 'core', max: 3, weight: 0.5, effects: [{ stat: 'critMultiplier', op: 'add', value: 0.6 }] },
  { id: 'core-hull', name: 'Thicker Wall', text: 'Wall strength +30, and repairs 30', group: 'core', max: 3, weight: 0.6, effects: [{ stat: 'hullMax', op: 'add', value: 30 }, { stat: 'repair', op: 'add', value: 30 }] },
  { id: 'core-regen', name: 'Mason Drones', text: 'Wall repairs 0.4 every second', group: 'core', max: 3, weight: 0.6, effects: [{ stat: 'hullRegen', op: 'add', value: 0.4 }] },
  { id: 'core-repair', name: 'Patch Job', text: 'Repair 40 wall strength now', group: 'core', max: 99, weight: 0.4, effects: [{ stat: 'repair', op: 'add', value: 40 }] },

  { id: 'combo-plasma', name: 'Plasma Slugs', text: 'Slugs set enemies on fire', group: 'combo', max: 1, weight: 4, combines: ['railgun', 'mortar'], effects: [{ stat: 'plasmaSlugs', op: 'add', value: 1 }] },
  { id: 'combo-conductor', name: 'Conductor Rounds', text: 'Every 6th slug hit releases a lightning arc', group: 'combo', max: 1, weight: 4, combines: ['railgun', 'coil'], effects: [{ stat: 'conductor', op: 'add', value: 1 }] },
  { id: 'combo-firestorm', name: 'Firestorm', text: 'Wells burn everything inside them', group: 'combo', max: 1, weight: 4, combines: ['mortar', 'well'], effects: [{ stat: 'firestorm', op: 'add', value: 1 }] },
  { id: 'combo-stormwell', name: 'Storm Well', text: 'Wells release a lightning arc twice a second', group: 'combo', max: 1, weight: 4, combines: ['coil', 'well'], effects: [{ stat: 'stormwell', op: 'add', value: 1 }] },
]

export const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]))
export const COMBO_CARDS_NEEDED = 3
