import type { EnemyDef, EnemyId } from './types.ts'

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  husk: { id: 'husk', name: 'Husk', text: 'Slow, plain and numerous.', hp: 24, speed: 34, radius: 13, damage: 4, attackInterval: 1.2, range: 0, xp: 1, mass: 1, sides: 6, boss: false, phases: [{ weak: [], resist: [] }] },
  mite: { id: 'mite', name: 'Mite', text: 'Tiny. Pours out of Broods and bosses.', hp: 9, speed: 52, radius: 8, damage: 2, attackInterval: 1, range: 0, xp: 0.3, mass: 0.6, sides: 3, boss: false, phases: [{ weak: ['volt'], resist: [] }] },
  skitter: { id: 'skitter', name: 'Skitter', text: 'Fast and fragile.', hp: 15, speed: 78, radius: 10, damage: 3, attackInterval: 0.9, range: 0, xp: 1, mass: 0.7, sides: 3, boss: false, phases: [{ weak: ['heat'], resist: ['gravity'] }] },
  plate: { id: 'plate', name: 'Plate', text: 'Armor that slugs glance off.', hp: 72, speed: 24, radius: 18, damage: 9, attackInterval: 1.6, range: 0, xp: 3, mass: 3, sides: 4, boss: false, phases: [{ weak: ['heat'], resist: ['kinetic'] }] },
  wisp: { id: 'wisp', name: 'Wisp', text: 'Half ghost. Flames pass through it.', hp: 32, speed: 46, radius: 12, damage: 5, attackInterval: 1.2, range: 0, xp: 1.6, mass: 0.8, sides: 0, boss: false, phases: [{ weak: ['volt'], resist: ['heat'] }] },
  brood: { id: 'brood', name: 'Brood', text: 'Bursts into Mites when it dies.', hp: 58, speed: 28, radius: 17, damage: 6, attackInterval: 1.4, range: 0, xp: 2.2, mass: 2, sides: 8, boss: false, phases: [{ weak: ['gravity'], resist: ['volt'] }], splitsInto: { enemy: 'mite', count: 4 } },
  spitter: { id: 'spitter', name: 'Spitter', text: 'Stops short and shoots at the wall.', hp: 38, speed: 36, radius: 13, damage: 4, attackInterval: 2, range: 230, xp: 2, mass: 1.2, sides: 5, boss: false, phases: [{ weak: ['kinetic'], resist: ['gravity'] }] },
  warden: { id: 'warden', name: 'Warden', text: 'Leads every fifth wave.', hp: 620, speed: 17, radius: 32, damage: 22, attackInterval: 2, range: 0, xp: 14, mass: 14, sides: 6, boss: true, phases: [{ weak: ['heat'], resist: ['gravity'] }, { weak: ['kinetic'], resist: ['heat'] }] },
  leviathan: { id: 'leviathan', name: 'Leviathan', text: 'Changes its weakness as it is worn down.', hp: 1500, speed: 11, radius: 50, damage: 40, attackInterval: 2, range: 0, xp: 60, mass: 40, sides: 9, boss: true, phases: [{ weak: ['volt'], resist: ['kinetic'] }, { weak: ['gravity'], resist: ['heat'] }, { weak: ['heat', 'kinetic'], resist: ['volt'] }], summons: { enemy: 'mite', count: 5, every: 5 } },
}
