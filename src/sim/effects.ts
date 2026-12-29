import type { Effect } from '../content/types.ts'
import type { World } from './world.ts'

export const repairWall = (world: World, amount: number): void => {
  world.hull = Math.min(world.stats.hullMax, world.hull + amount)
}

export const applyEffects = (world: World, effects: Effect[]): void => {
  for (const effect of effects) {
    if (effect.stat === 'repair') repairWall(world, effect.value)
    else if (effect.op === 'add') world.stats[effect.stat] += effect.value
    else world.stats[effect.stat] *= effect.value
  }
}
