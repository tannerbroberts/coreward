import { ENEMIES } from '../content/enemies.ts'
import { SKILLS } from '../content/skills.ts'
import type { EnemyId, SkillId } from '../content/types.ts'
import { openDraft } from './draft.ts'
import { repairWall } from './effects.ts'
import { nextRandom, randomBetween } from './rng.ts'
import { ARENA, STEP, xpForLevel, type Enemy, type Well, type World } from './world.ts'

const THREAT_HP = 1.35
const THREAT_DAMAGE = 1.15
const THREAT_SPEED = 0.04
const RESIST_MULTIPLIER = 0.5
const SLUG_SPEED = 900
const SLUG_RADIUS = 5
const BARREL_SPREAD = 0.075
const SHELL_FLIGHT = 0.7
const BURN_DURATION = 3
const ARC_JUMP = 140
const ARC_FALLOFF = 0.88
const WELL_TICK = 0.25
const STORM_TICK = 0.5
const STUN_DURATION = 0.7
const WAVE_BREAK = 2
const WAVE_OVERLAP_TIME = 14

interface Point {
  x: number
  y: number
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))
const isTargetable = (enemy: Enemy): boolean => enemy.hp > 0 && enemy.y > ARENA.entryY

const spawnEnemy = (world: World, id: EnemyId, x: number, y: number): void => {
  const def = ENEMIES[id]
  const hp = def.hp * world.stage.hpScale * THREAT_HP ** world.threat * world.stage.hpGrowth ** (world.wave - 1)
  world.enemies.push({
    id: world.nextEnemyId++,
    def,
    x: clamp(x, def.radius, ARENA.width - def.radius),
    y,
    hp,
    maxHp: hp,
    damage: def.damage * THREAT_DAMAGE ** world.threat * world.stage.damageGrowth ** (world.wave - 1),
    affinity: def.phases[0]!,
    attackTimer: def.attackInterval * 0.5,
    summonTimer: def.summons?.every ?? 0,
    healTimer: def.heals?.every ?? 0,
    burn: 0,
    burnTime: 0,
    stunTime: 0,
    hitFlash: 0,
    drift: randomBetween(world.rng.spawn, 0, Math.PI * 2),
  })
}

const startWave = (world: World): void => {
  if (world.wave > 0) repairWall(world, world.stats.waveRepair)
  world.wave += 1
  world.waveTime = 0
  const groups = world.stage.waves[world.wave - 1]!
  world.pending = groups
    .flatMap((group) => Array.from({ length: group.count }, (_, index) => ({ at: group.start + index * group.gap, enemy: group.enemy })))
    .sort((a, b) => a.at - b.at)
  world.events.push({ kind: 'wave', wave: world.wave, boss: groups.some((group) => ENEMIES[group.enemy].boss) })
}

const advanceWaves = (world: World): void => {
  if (world.wave === 0) {
    startWave(world)
    return
  }
  world.waveTime += STEP
  while (world.pending.length > 0 && world.pending[0]!.at <= world.waveTime) {
    const { enemy } = world.pending.shift()!
    const { radius, boss } = ENEMIES[enemy]
    const x = boss ? ARENA.width / 2 : randomBetween(world.rng.spawn, radius + 12, ARENA.width - radius - 12)
    spawnEnemy(world, enemy, x, ARENA.entryY - radius)
  }
  if (world.pending.length > 0) return
  const isLastWave = world.wave === world.stage.waves.length
  if (world.enemies.length === 0) {
    if (isLastWave) world.phase = 'won'
    else if (world.waveTime > WAVE_BREAK) startWave(world)
    return
  }
  const lastSpawn = Math.max(...world.stage.waves[world.wave - 1]!.map((group) => group.start + (group.count - 1) * group.gap))
  if (!isLastWave && world.waveTime > lastSpawn + WAVE_OVERLAP_TIME) startWave(world)
}

const hurt = (world: World, enemy: Enemy, skill: SkillId, base: number, canCrit = true): void => {
  if (enemy.hp <= 0) return
  const { type } = SKILLS[skill]
  const weak = enemy.affinity.weak.includes(type)
  const resisted = enemy.affinity.resist.includes(type)
  const crit = canCrit && nextRandom(world.rng.combat) < world.stats.critChance
  const amount =
    base *
    world.stats.damage *
    (weak ? world.stats.weakMultiplier : 1) *
    (enemy.def.boss ? world.stats.bossDamage : 1) *
    (resisted ? RESIST_MULTIPLIER : 1) *
    (crit ? world.stats.critMultiplier : 1)
  world.damageDealt[skill] += Math.min(amount, enemy.hp)
  enemy.hp -= amount
  enemy.hitFlash = 0.08
  world.events.push({ kind: 'hit', x: enemy.x, y: enemy.y - enemy.def.radius, amount, type, crit, weak })
  const phaseIndex = Math.min(enemy.def.phases.length - 1, Math.floor((1 - Math.max(0, enemy.hp) / enemy.maxHp) * enemy.def.phases.length))
  const affinity = enemy.def.phases[phaseIndex]!
  if (affinity !== enemy.affinity && enemy.hp > 0) {
    enemy.affinity = affinity
    world.events.push({ kind: 'phase', x: enemy.x, y: enemy.y })
  }
}

const ignite = (world: World, enemy: Enemy, strength: number): void => {
  enemy.burn = Math.max(enemy.burnTime > 0 ? enemy.burn : 0, world.stats.mortarBurn * strength)
  enemy.burnTime = BURN_DURATION
}

const frontmost = (world: World): Enemy | null => {
  let best: Enemy | null = null
  for (const enemy of world.enemies) {
    if (isTargetable(enemy) && (!best || enemy.y + enemy.def.radius > best.y + best.def.radius)) best = enemy
  }
  return best
}

const densest = (world: World, radius: number, exclude: Enemy[]): Enemy | null => {
  let best: Enemy | null = null
  let bestScore = -1
  for (const candidate of world.enemies) {
    if (!isTargetable(candidate) || exclude.includes(candidate)) continue
    let score = candidate.y / ARENA.wallY
    for (const other of world.enemies) {
      if (isTargetable(other) && distance(candidate, other) < radius) score += other.def.boss ? 4 : 1
    }
    if (score > bestScore) {
      best = candidate
      bestScore = score
    }
  }
  return best
}

const releaseArc = (world: World, origin: Point, chains: number, damage: number): boolean => {
  const struck: Enemy[] = []
  const points: Point[] = [{ x: origin.x, y: origin.y }]
  let from = origin
  let reach = Infinity
  let power = damage
  while (struck.length < chains) {
    let nearest: Enemy | null = null
    for (const enemy of world.enemies) {
      if (!isTargetable(enemy) || struck.includes(enemy)) continue
      const gap = distance(from, enemy)
      if (gap < reach && (!nearest || gap < distance(from, nearest))) nearest = enemy
    }
    if (!nearest) break
    struck.push(nearest)
    points.push({ x: nearest.x, y: nearest.y })
    hurt(world, nearest, 'coil', power)
    if (!nearest.def.boss && nextRandom(world.rng.combat) < world.stats.coilStun) nearest.stunTime = STUN_DURATION
    power *= ARC_FALLOFF
    from = nearest
    reach = ARC_JUMP
  }
  if (struck.length > 0) world.events.push({ kind: 'arc', points })
  return struck.length > 0
}

const fireRailgun = (world: World): boolean => {
  const target = frontmost(world)
  if (!target) return false
  const origin = { x: ARENA.guardianX, y: ARENA.guardianY }
  const travel = distance(origin, target) / SLUG_SPEED
  const isMoving = target.stunTime <= 0 && target.y < ARENA.wallY - target.def.range - target.def.radius
  const aim = world.aim ?? { x: target.x, y: target.y + (isMoving ? target.def.speed * travel : 0) }
  const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x)
  const barrels = world.stats.railgunBarrels
  for (let barrel = 0; barrel < barrels; barrel++) {
    const slugAngle = angle + (barrel - (barrels - 1) / 2) * BARREL_SPREAD
    world.slugs.push({
      x: origin.x + Math.cos(slugAngle) * 34,
      y: origin.y + Math.sin(slugAngle) * 34,
      vx: Math.cos(slugAngle) * SLUG_SPEED,
      vy: Math.sin(slugAngle) * SLUG_SPEED,
      pierce: world.stats.railgunPierce,
      hit: [],
    })
  }
  world.events.push({ kind: 'shot', angle })
  return true
}

const fireMortar = (world: World): boolean => {
  const chosen: Enemy[] = []
  for (let shell = 0; shell < world.stats.mortarShells; shell++) {
    const target = densest(world, world.stats.mortarRadius, chosen) ?? chosen[0]
    if (!target) return false
    chosen.push(target)
    const aim = shell === 0 && world.aim ? world.aim : target
    world.shells.push({ fromX: ARENA.guardianX, fromY: ARENA.guardianY, x: aim.x, y: Math.min(aim.y, ARENA.wallY), age: -shell * 0.12, flight: SHELL_FLIGHT })
  }
  return true
}

const fireWell = (world: World): boolean => {
  const target = densest(world, world.stats.wellRadius, [])
  if (!target) return false
  world.wells.push({ x: target.x, y: Math.min(target.y, ARENA.wallY - 40), radius: world.stats.wellRadius, age: 0, duration: world.stats.wellDuration, tick: 0, arcTick: 0 })
  world.events.push({ kind: 'well' })
  return true
}

const WEAPONS: Record<SkillId, { rate: (world: World) => number; fire: (world: World) => boolean }> = {
  railgun: { rate: (world) => world.stats.railgunRate, fire: fireRailgun },
  mortar: { rate: (world) => world.stats.mortarRate, fire: fireMortar },
  coil: {
    rate: (world) => world.stats.coilRate,
    fire: (world) => releaseArc(world, { x: ARENA.guardianX, y: ARENA.guardianY - 30 }, world.stats.coilChains, world.stats.coilDamage),
  },
  well: { rate: (world) => world.stats.wellRate, fire: fireWell },
}

const fireWeapons = (world: World): void => {
  for (const skill of Object.keys(WEAPONS) as SkillId[]) {
    if (world.stats[`${skill}Owned`] <= 0) continue
    world.cooldowns[skill] -= STEP
    if (world.cooldowns[skill] > 0) continue
    const weapon = WEAPONS[skill]
    world.cooldowns[skill] = weapon.fire(world) ? world.cooldowns[skill] + 1 / weapon.rate(world) : 0
  }
}

const moveSlugs = (world: World): void => {
  for (const slug of world.slugs) {
    slug.x += slug.vx * STEP
    slug.y += slug.vy * STEP
    for (const enemy of world.enemies) {
      if (slug.pierce < 0) break
      if (enemy.hp <= 0 || slug.hit.includes(enemy.id) || distance(slug, enemy) > enemy.def.radius + SLUG_RADIUS) continue
      slug.hit.push(enemy.id)
      slug.pierce -= 1
      hurt(world, enemy, 'railgun', world.stats.railgunDamage)
      enemy.y -= world.stats.railgunKnockback / enemy.def.mass
      if (world.stats.plasmaSlugs > 0) ignite(world, enemy, 1)
      world.slugHits += 1
      if (world.stats.conductor > 0 && world.slugHits % 6 === 0) releaseArc(world, slug, world.stats.coilChains, world.stats.coilDamage)
    }
  }
  world.slugs = world.slugs.filter((slug) => slug.pierce >= 0 && slug.y > -20 && slug.x > -20 && slug.x < ARENA.width + 20 && slug.y < ARENA.height)
}

const moveShells = (world: World): void => {
  for (const shell of world.shells) {
    shell.age += STEP
    if (shell.age < shell.flight) continue
    world.events.push({ kind: 'blast', x: shell.x, y: shell.y, radius: world.stats.mortarRadius })
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0 || distance(shell, enemy) > world.stats.mortarRadius + enemy.def.radius) continue
      hurt(world, enemy, 'mortar', world.stats.mortarDamage)
      ignite(world, enemy, 1)
    }
  }
  world.shells = world.shells.filter((shell) => shell.age < shell.flight)
}

const crushInside = (world: World, well: Well): void => {
  for (const enemy of world.enemies) {
    if (distance(well, enemy) > well.radius + enemy.def.radius) continue
    hurt(world, enemy, 'well', world.stats.wellDamage * WELL_TICK, false)
    if (world.stats.firestorm > 0) ignite(world, enemy, 1.3)
  }
}

const advanceWells = (world: World): void => {
  for (const well of world.wells) {
    well.age += STEP
    well.tick += STEP
    well.arcTick += STEP
    for (const enemy of world.enemies) {
      const gap = distance(well, enemy)
      if (gap > well.radius || gap < 2) continue
      const pull = Math.min(gap, (world.stats.wellPull / Math.max(1, enemy.def.mass)) * STEP)
      enemy.x += ((well.x - enemy.x) / gap) * pull
      enemy.y += ((well.y - enemy.y) / gap) * pull
    }
    if (well.tick >= WELL_TICK) {
      well.tick -= WELL_TICK
      crushInside(world, well)
    }
    if (world.stats.stormwell > 0 && well.arcTick >= STORM_TICK) {
      well.arcTick -= STORM_TICK
      releaseArc(world, well, Math.ceil(world.stats.coilChains / 2), world.stats.coilDamage * 0.7)
    }
  }
  world.wells = world.wells.filter((well) => well.age < well.duration)
}

const advanceEnemies = (world: World): void => {
  for (const enemy of [...world.enemies]) {
    enemy.hitFlash = Math.max(0, enemy.hitFlash - STEP)
    if (enemy.burnTime > 0) {
      const before = Math.floor(enemy.burnTime * 2)
      enemy.burnTime -= STEP
      if (Math.floor(enemy.burnTime * 2) !== before) hurt(world, enemy, 'mortar', enemy.burn / 2, false)
    }
    if (enemy.hp <= 0) continue
    if (enemy.stunTime > 0) {
      enemy.stunTime -= STEP
      continue
    }
    const { summons } = enemy.def
    if (summons) {
      enemy.summonTimer -= STEP
      if (enemy.summonTimer <= 0) {
        enemy.summonTimer = summons.every
        for (let index = 0; index < summons.count; index++) {
          spawnEnemy(world, summons.enemy, enemy.x + (index - (summons.count - 1) / 2) * 26, enemy.y + enemy.def.radius)
        }
      }
    }
    const { heals } = enemy.def
    if (heals) {
      enemy.healTimer -= STEP
      if (enemy.healTimer <= 0) {
        enemy.healTimer = heals.every
        world.events.push({ kind: 'heal', x: enemy.x, y: enemy.y, radius: heals.radius })
        for (const other of world.enemies) {
          if (other.hp <= 0 || other === enemy || other.def.boss || distance(enemy, other) > heals.radius) continue
          other.hp = Math.min(other.maxHp, other.hp + other.maxHp * heals.fraction)
        }
      }
    }
    const stopY = ARENA.wallY - enemy.def.radius - enemy.def.range
    if (enemy.y < stopY) {
      enemy.y = Math.min(stopY, enemy.y + enemy.def.speed * (1 + THREAT_SPEED * world.threat) * STEP)
      const sway = Math.sin(world.time * 1.6 + enemy.drift) * (enemy.def.boss ? 4 : 11)
      enemy.x = clamp(enemy.x + sway * STEP, enemy.def.radius, ARENA.width - enemy.def.radius)
      continue
    }
    enemy.attackTimer -= STEP
    if (enemy.attackTimer > 0) continue
    enemy.attackTimer = enemy.def.attackInterval
    world.hull -= enemy.damage
    world.events.push({ kind: 'wallHit', x: enemy.x, fromY: enemy.y, ranged: enemy.def.range > 0 })
  }
}

const collectDead = (world: World): void => {
  const dead = world.enemies.filter((enemy) => enemy.hp <= 0)
  if (dead.length === 0) return
  world.enemies = world.enemies.filter((enemy) => enemy.hp > 0)
  for (const enemy of dead) {
    world.kills += 1
    world.xp += enemy.def.xp * world.stats.xpGain
    repairWall(world, world.stats.killRepair)
    world.events.push({ kind: 'kill', x: enemy.x, y: enemy.y, radius: enemy.def.radius, boss: enemy.def.boss, color: enemy.affinity.weak[0] ?? null })
    const { splitsInto } = enemy.def
    for (let index = 0; index < (splitsInto?.count ?? 0); index++) {
      spawnEnemy(world, splitsInto!.enemy, enemy.x + randomBetween(world.rng.combat, -24, 24), enemy.y + randomBetween(world.rng.combat, -16, 16))
    }
  }
  while (world.xp >= xpForLevel(world.level)) {
    world.xp -= xpForLevel(world.level)
    world.level += 1
    world.draftsOwed += 1
  }
}

export const step = (world: World): void => {
  if (world.phase !== 'playing') return
  world.time += STEP
  advanceWaves(world)
  fireWeapons(world)
  moveSlugs(world)
  moveShells(world)
  advanceWells(world)
  advanceEnemies(world)
  collectDead(world)
  world.hull = Math.min(world.stats.hullMax, world.hull + world.stats.hullRegen * STEP)
  if (world.hull <= 0) {
    world.hull = 0
    world.phase = 'lost'
  } else if (world.phase === 'playing' && world.draftsOwed > 0) openDraft(world)
}
