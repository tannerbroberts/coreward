import { Application, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js'
import { DAMAGE_TYPES } from '../content/skills.ts'
import { ENEMIES } from '../content/enemies.ts'
import type { EnemyDef } from '../content/types.ts'
import { ARENA, type World, type WorldEvent } from '../sim/world.ts'

const PLAIN = '#8fa5a1'
const MAX_NUMBERS = 36
const MAX_PARTICLES = 220
const TEXTURE_SCALE = 3

interface Particle { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string }
interface Flash { life: number; total: number; draw: (graphics: Graphics, strength: number) => void }
interface FloatingNumber { text: Text; life: number }

const polygon = (sides: number, radius: number): number[] =>
  Array.from({ length: sides }, (_, index) => {
    const angle = (index / sides) * Math.PI * 2 + Math.PI / 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  }).flat()

const outline = (graphics: Graphics, sides: number, radius: number): Graphics =>
  sides === 0 ? graphics.circle(0, 0, radius) : graphics.poly(polygon(sides, radius))

const drawEnemy = (def: EnemyDef, phase: number): Graphics => {
  const affinity = def.phases[phase]!
  const weak = affinity.weak[0]
  const resist = affinity.resist[0]
  const graphics = new Graphics()
  outline(graphics, def.sides, def.radius).fill('#21383a').stroke({ width: def.boss ? 5 : 3, color: resist ? DAMAGE_TYPES[resist].color : PLAIN })
  outline(graphics, def.sides, def.radius * 0.48).fill(weak ? DAMAGE_TYPES[weak].color : PLAIN)
  return graphics
}

export interface Renderer {
  app: Application
  draw: (world: World, elapsed: number) => void
  consume: (events: WorldEvent[]) => void
  reset: () => void
}

export const createRenderer = async (host: HTMLElement): Promise<Renderer> => {
  const app = new Application()
  await app.init({ background: '#0d1a1c', antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, width: host.clientWidth || 540, height: host.clientHeight || 960 })
  host.append(app.canvas)
  const root = new Container()
  app.stage.addChild(root)
  const fit = (): void => {
    if (host.clientWidth === 0) return
    app.renderer.resize(host.clientWidth, host.clientHeight)
    root.scale.set(host.clientWidth / ARENA.width)
  }
  new ResizeObserver(fit).observe(host)
  fit()

  const ground = new Graphics()
  for (let y = 60; y < ARENA.wallY; y += 74) ground.moveTo(0, y).lineTo(ARENA.width, y)
  for (const x of [90, 180, 270, 360, 450]) ground.moveTo(270 + (x - 270) * 0.72, 0).lineTo(x, ARENA.wallY)
  ground.stroke({ width: 1, color: '#1a2f32' })
  const under = new Graphics()
  const enemyLayer = new Container()
  const over = new Graphics()
  const wall = new Graphics()
  const guardian = new Container()
  const barrel = new Graphics().roundRect(4, -6, 36, 12, 3).fill('#f2e3b3')
  const body = new Graphics().poly(polygon(6, 24)).fill('#24464a').stroke({ width: 3, color: '#f2c14e' }).circle(0, 0, 9).fill('#f2c14e')
  guardian.position.set(ARENA.guardianX, ARENA.guardianY)
  barrel.rotation = -Math.PI / 2
  guardian.addChild(barrel, body)
  const numberLayer = new Container()
  root.addChild(ground, under, enemyLayer, wall, over, guardian, numberLayer)

  const textures = new Map<string, Texture>()
  for (const def of Object.values(ENEMIES)) {
    def.phases.forEach((_, phase) => {
      textures.set(`${def.id}:${phase}`, app.renderer.generateTexture({ target: drawEnemy(def, phase), resolution: TEXTURE_SCALE, antialias: true }))
    })
  }

  const sprites = new Map<number, Sprite>()
  let particles: Particle[] = []
  let flashes: Flash[] = []
  const numbers: FloatingNumber[] = Array.from({ length: MAX_NUMBERS }, () => {
    const text = new Text({ text: '', style: { fontFamily: 'Avenir Next, Segoe UI, Roboto, sans-serif', fontWeight: '700', fontSize: 17, fill: '#ffffff', stroke: { color: '#081112', width: 4 } } })
    text.anchor.set(0.5)
    text.visible = false
    numberLayer.addChild(text)
    return { text, life: 0 }
  })
  let nextNumber = 0
  let shake = 0
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const addFlash = (total: number, draw: Flash['draw']): void => { flashes.push({ life: total, total, draw }) }
  const burst = (x: number, y: number, color: string, count: number, speed: number): void => {
    for (let index = 0; index < count && particles.length < MAX_PARTICLES; index++) {
      const angle = Math.random() * Math.PI * 2
      const pace = speed * (0.4 + Math.random() * 0.6)
      particles.push({ x, y, vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace, life: 0.45, size: 2 + Math.random() * 2.5, color })
    }
  }
  const showNumber = (event: Extract<WorldEvent, { kind: 'hit' }>): void => {
    const slot = numbers[nextNumber]!
    nextNumber = (nextNumber + 1) % MAX_NUMBERS
    slot.life = 0.6
    slot.text.text = String(Math.max(1, Math.round(event.amount)))
    slot.text.tint = DAMAGE_TYPES[event.type].color
    slot.text.scale.set(event.crit ? 1.35 : 0.95)
    slot.text.position.set(event.x + (Math.random() - 0.5) * 18, event.y - 6)
    slot.text.visible = true
  }

  const consume = (events: WorldEvent[]): void => {
    for (const event of events) {
      if (event.kind === 'hit' && (event.crit || event.weak)) showNumber(event)
      else if (event.kind === 'kill') {
        burst(event.x, event.y, event.color ? DAMAGE_TYPES[event.color].color : PLAIN, event.boss ? 60 : 7, event.boss ? 320 : 130)
        if (event.boss) shake = 1
      } else if (event.kind === 'arc') {
        const jagged = event.points.slice(1).flatMap((point, index) => {
          const from = event.points[index]!
          const bend = (Math.random() - 0.5) * 26
          return [{ x: (from.x + point.x) / 2 + bend, y: (from.y + point.y) / 2 - bend }, point]
        })
        addFlash(0.18, (graphics, strength) => {
          graphics.moveTo(event.points[0]!.x, event.points[0]!.y)
          for (const point of jagged) graphics.lineTo(point.x, point.y)
          graphics.stroke({ width: 1 + strength * 3, color: DAMAGE_TYPES.volt.color, alpha: strength })
        })
      } else if (event.kind === 'blast') {
        burst(event.x, event.y, DAMAGE_TYPES.heat.color, 9, 170)
        addFlash(0.28, (graphics, strength) => graphics.circle(event.x, event.y, event.radius * (1.05 - strength * 0.35)).fill({ color: DAMAGE_TYPES.heat.color, alpha: strength * 0.38 }))
      } else if (event.kind === 'shot') barrel.rotation = event.angle
      else if (event.kind === 'wallHit') {
        shake = Math.max(shake, 0.35)
        burst(event.x, ARENA.wallY, '#ef6461', 5, 110)
        if (event.ranged) addFlash(0.2, (graphics, strength) => graphics.moveTo(event.x, event.fromY).lineTo(event.x, ARENA.wallY).stroke({ width: 3, color: '#ef6461', alpha: strength }))
      } else if (event.kind === 'heal') {
        addFlash(0.4, (graphics, strength) => graphics.circle(event.x, event.y, event.radius * (1 - strength * 0.6)).stroke({ width: 3, color: '#7cc79a', alpha: strength }))
      } else if (event.kind === 'phase') {
        addFlash(0.5, (graphics, strength) => graphics.circle(event.x, event.y, 50 + (1 - strength) * 110).stroke({ width: 5, color: '#ffffff', alpha: strength }))
      }
    }
  }

  const drawEnemies = (world: World): void => {
    const alive = new Set<number>()
    for (const enemy of world.enemies) {
      alive.add(enemy.id)
      let sprite = sprites.get(enemy.id)
      if (!sprite) {
        sprite = new Sprite()
        sprite.anchor.set(0.5)
        sprites.set(enemy.id, sprite)
        enemyLayer.addChild(sprite)
      }
      sprite.texture = textures.get(`${enemy.def.id}:${enemy.def.phases.indexOf(enemy.affinity)}`)!
      sprite.position.set(enemy.x, enemy.y)
      sprite.alpha = enemy.hitFlash > 0 ? 0.62 : 1
      sprite.rotation = enemy.stunTime > 0 ? Math.sin(world.time * 40) * 0.12 : 0
      if (enemy.burnTime > 0) over.circle(enemy.x, enemy.y - enemy.def.radius * 0.9, 3 + Math.sin(world.time * 18 + enemy.drift)).fill(DAMAGE_TYPES.heat.color)
      if (enemy.hp < enemy.maxHp && !enemy.def.boss) {
        const width = enemy.def.radius * 2
        const top = enemy.y - enemy.def.radius - 8
        over.rect(enemy.x - enemy.def.radius, top, width, 3).fill('#081112')
        over.rect(enemy.x - enemy.def.radius, top, width * Math.max(0, enemy.hp / enemy.maxHp), 3).fill('#ecf2e8')
      }
    }
    for (const [id, sprite] of sprites) {
      if (alive.has(id)) continue
      sprite.destroy()
      sprites.delete(id)
    }
  }

  const draw = (world: World, elapsed: number): void => {
    under.clear()
    over.clear()
    wall.clear()
    const health = world.hull / world.stats.hullMax
    wall.rect(0, ARENA.wallY, ARENA.width, 12).fill(health < 0.3 ? '#8c3b39' : '#3b5f62')
    for (let x = 0; x < ARENA.width; x += 45) wall.rect(x + 2, ARENA.wallY + 2, 41, 8).fill(health < 0.3 ? '#ef6461' : '#6f9a97')
    for (const well of world.wells) {
      const fade = Math.min(1, well.age * 6, (well.duration - well.age) * 4)
      under.circle(well.x, well.y, well.radius).fill({ color: DAMAGE_TYPES.gravity.color, alpha: 0.13 * fade })
      for (let ring = 0; ring < 3; ring++) {
        const shrink = 1 - ((well.age * 0.9 + ring / 3) % 1)
        under.circle(well.x, well.y, well.radius * shrink).stroke({ width: 2, color: DAMAGE_TYPES.gravity.color, alpha: 0.65 * fade * shrink })
      }
    }
    drawEnemies(world)
    for (const slug of world.slugs) over.moveTo(slug.x, slug.y).lineTo(slug.x - slug.vx * 0.018, slug.y - slug.vy * 0.018)
    if (world.slugs.length > 0) over.stroke({ width: 4, color: world.stats.plasmaSlugs > 0 ? DAMAGE_TYPES.heat.color : DAMAGE_TYPES.kinetic.color, cap: 'round' })
    for (const shell of world.shells) {
      if (shell.age < 0) continue
      const progress = shell.age / shell.flight
      over.circle(shell.fromX + (shell.x - shell.fromX) * progress, shell.fromY + (shell.y - shell.fromY) * progress - Math.sin(progress * Math.PI) * 90, 7).fill(DAMAGE_TYPES.heat.color)
      over.circle(shell.x, shell.y, world.stats.mortarRadius * progress).stroke({ width: 1.5, color: DAMAGE_TYPES.heat.color, alpha: 0.4 })
    }
    if (world.aim) {
      over.circle(world.aim.x, world.aim.y, 15).moveTo(world.aim.x - 23, world.aim.y).lineTo(world.aim.x + 23, world.aim.y).moveTo(world.aim.x, world.aim.y - 23).lineTo(world.aim.x, world.aim.y + 23)
      over.stroke({ width: 2, color: '#f2c14e' })
    }
    for (const flash of flashes) {
      flash.life -= elapsed
      if (flash.life > 0) flash.draw(over, flash.life / flash.total)
    }
    flashes = flashes.filter((flash) => flash.life > 0)
    for (const particle of particles) {
      particle.life -= elapsed
      particle.x += particle.vx * elapsed
      particle.y += particle.vy * elapsed
      if (particle.life > 0) over.circle(particle.x, particle.y, particle.size).fill({ color: particle.color, alpha: Math.min(1, particle.life * 3) })
    }
    particles = particles.filter((particle) => particle.life > 0)
    for (const number of numbers) {
      if (number.life <= 0) continue
      number.life -= elapsed
      number.text.y -= 42 * elapsed
      number.text.alpha = Math.min(1, number.life * 4)
      number.text.visible = number.life > 0
    }
    shake = Math.max(0, shake - elapsed * 2.6)
    const jolt = calm ? 0 : shake * 7 * root.scale.x
    root.position.set((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt)
  }

  const reset = (): void => {
    for (const sprite of sprites.values()) sprite.destroy()
    sprites.clear()
    particles = []
    flashes = []
    for (const number of numbers) {
      number.life = 0
      number.text.visible = false
    }
    barrel.rotation = -Math.PI / 2
  }

  return { app, draw, consume, reset }
}
