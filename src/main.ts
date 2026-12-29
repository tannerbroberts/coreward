import './style.css'
import { DAMAGE_TYPES } from './content/skills.ts'
import { STAGE_BY_ID } from './content/stages.ts'
import { bankProgress, emptyHaul, isStageOpen, isThreatOpen, loadoutFor, type Haul } from './meta/progress.ts'
import { pickCard, rerollDraft } from './sim/draft.ts'
import { step } from './sim/step.ts'
import { ARENA, STEP, createWorld, xpForLevel, type World } from './sim/world.ts'
import { backupPanel, basePanel, chipsPanel, workshopPanel, type BaseActions } from './view/base.ts'
import { draftPanel, formatTime, guidePanel, pausePanel, resultPanel } from './view/panels.ts'
import { createRenderer } from './view/renderer.ts'
import { createSound } from './view/sound.ts'
import { loadSave, storeSave } from './view/storage.ts'

const SPEEDS = [1, 2, 3]
const MAX_FRAME = 0.1
const DRAFT_GUARD_MS = 250

type Screen = 'base' | 'guide' | 'run' | 'paused' | 'result'

const find = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T
const panel = find('panel')
const hud = find('hud')
const banner = find('banner')
const sound = createSound()
const renderer = await createRenderer(find('arena'))

const freshSeed = (): number => Math.floor(Math.random() * 1_000_000_000)
const linkedSeed = (): number | null => {
  const raw = new URLSearchParams(location.search).get('seed')
  return raw !== null && /^\d{1,9}$/.test(raw) ? Number(raw) : null
}

let screen: Screen = 'base'
let save = loadSave()
let haul: Haul = emptyHaul()
let nextSeed = linkedSeed()
let world: World = createWorld(0, STAGE_BY_ID.get(save.stage)!)
let speedIndex = 0
let backlog = 0
let draftOpenedAt = 0

const show = (children: (Node | string)[], keepScroll = false): void => {
  const scroll = keepScroll ? panel.scrollTop : 0
  panel.replaceChildren(...children)
  banner.classList.remove('show')
  panel.hidden = false
  panel.scrollTop = scroll
}

const chooseLinkedStage = (): void => {
  const query = new URLSearchParams(location.search)
  const stage = STAGE_BY_ID.get(query.get('stage') ?? '')
  const threat = Number(query.get('threat') ?? 0)
  if (!stage || !isStageOpen(save, stage) || !Number.isInteger(threat) || threat < 0 || !isThreatOpen(save, stage, threat)) return
  save.stage = stage.id
  save.threat = threat
}

const openBasePage = (build: typeof basePanel, keepScroll = false): void => {
  const refresh = (): void => {
    storeSave(save)
    openBasePage(build, true)
  }
  const actions: BaseActions = {
    onStart: () => startRun(),
    onWorkshop: () => openBasePage(workshopPanel),
    onChips: () => openBasePage(chipsPanel),
    onEnemies: () => openGuide(openBase),
    onBackup: () => openBasePage(backupPanel),
    onBase: openBase,
    onChange: refresh,
    onRestore: (restored) => {
      save = restored
      storeSave(save)
      openBase()
    },
  }
  screen = 'base'
  hud.hidden = true
  show(build(save, actions), keepScroll)
}

const openBase = (): void => openBasePage(basePanel)

const openGuide = (onBack: () => void): void => {
  screen = 'guide'
  show(guidePanel(onBack))
}

const startRun = (): void => {
  const stage = STAGE_BY_ID.get(save.stage)!
  const threat = isThreatOpen(save, stage, save.threat) ? save.threat : 0
  world = createWorld(nextSeed ?? freshSeed(), stage, loadoutFor(save, threat))
  nextSeed = null
  haul = emptyHaul()
  save.runs += 1
  storeSave(save)
  renderer.reset()
  sound.wake()
  backlog = 0
  screen = 'run'
  panel.hidden = true
  hud.hidden = false
}

const openPause = (): void => {
  if (screen !== 'run' || world.phase === 'won' || world.phase === 'lost') return
  screen = 'paused'
  world.aim = null
  show(pausePanel(world, resume, () => openGuide(openPauseFromGuide), endRun))
}

const openPauseFromGuide = (): void => {
  screen = 'run'
  openPause()
}

const resume = (): void => {
  screen = 'run'
  if (world.phase === 'draft') showDraft()
  else panel.hidden = true
}

const endRun = (): void => {
  bank()
  world.phase = 'lost'
  openResult()
}

const bank = (): void => {
  if (bankProgress(save, haul, world, Math.random)) storeSave(save)
}

const showDraft = (): void => {
  world.aim = null
  draftOpenedAt = performance.now()
  sound.play('draft')
  show(draftPanel(world, pick, reroll))
}

const pick = (id: string): void => {
  if (performance.now() - draftOpenedAt < DRAFT_GUARD_MS) return
  pickCard(world, id)
  resume()
}

const reroll = (): void => {
  if (world.rerolls === 0) return
  rerollDraft(world)
  showDraft()
}

const shareSeed = async (button: HTMLButtonElement): Promise<void> => {
  const link = `${location.origin}/?seed=${world.seed}&stage=${world.stage.id}&threat=${world.threat}`
  try {
    await navigator.clipboard.writeText(link)
    button.textContent = 'Copied'
  } catch {
    window.prompt('Seed link', link)
  }
}

const openResult = (): void => {
  screen = 'result'
  hud.hidden = true
  show(resultPanel(world, haul, save, {
    onAgain: startRun,
    onBase: openBase,
    onWorkshop: () => openBasePage(workshopPanel),
    onShare: (button) => void shareSeed(button),
  }))
}

const announce = (text: string): void => {
  banner.textContent = text
  banner.classList.remove('show')
  void banner.offsetWidth
  banner.classList.add('show')
}

const setText = (id: string, text: string): void => {
  const node = find(id)
  if (node.textContent !== text) node.textContent = text
}
const setFill = (id: string, fraction: number): void => {
  find(id).style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`
}

const refreshHud = (): void => {
  setText('wave', `Wave ${Math.max(1, world.wave)} of ${world.stage.waves.length}`)
  setText('clock', formatTime(world.time))
  setText('hull', `${Math.ceil(world.hull)} / ${Math.round(world.stats.hullMax)}`)
  setText('level', `Level ${world.level}`)
  setText('kills', `Kills ${world.kills}`)
  setText('speed', `${SPEEDS[speedIndex]}x`)
  setText('mute', sound.isMuted() ? 'Sound off' : 'Sound on')
  setFill('hull-fill', world.hull / world.stats.hullMax)
  setFill('xp-fill', world.xp / xpForLevel(world.level))
  find('hull-fill').parentElement!.classList.toggle('low', world.hull / world.stats.hullMax < 0.3)
  const boss = world.enemies.find((enemy) => enemy.def.boss)
  find('boss').hidden = !boss
  if (!boss) return
  setText('boss-name', boss.def.name)
  setText('boss-weak', `Weak to ${boss.affinity.weak.map((type) => DAMAGE_TYPES[type].name).join(' and ')}`)
  find('boss-weak').style.color = DAMAGE_TYPES[boss.affinity.weak[0]!].color
  setFill('boss-fill', boss.hp / boss.maxHp)
}

const flushEvents = (): void => {
  renderer.consume(world.events)
  sound.consume(world.events)
  for (const event of world.events) if (event.kind === 'wave') announce(event.boss ? `Wave ${event.wave}: boss` : `Wave ${event.wave}`)
  world.events.length = 0
}

const advance = (elapsed: number): void => {
  backlog += Math.min(MAX_FRAME, elapsed) * SPEEDS[speedIndex]!
  while (backlog >= STEP && world.phase === 'playing') {
    step(world)
    backlog -= STEP
  }
  flushEvents()
  bank()
  if (world.phase === 'draft') {
    backlog = 0
    showDraft()
  } else if (world.phase !== 'playing') openResult()
}

renderer.app.ticker.add((ticker) => {
  const elapsed = Math.min(MAX_FRAME, ticker.elapsedMS / 1000)
  if (screen === 'run' && world.phase === 'playing') advance(elapsed)
  renderer.draw(world, screen === 'paused' || screen === 'guide' ? 0 : elapsed)
  if (!hud.hidden) refreshHud()
})

const canvas = renderer.app.canvas
const aimAt = (event: PointerEvent): void => {
  const bounds = canvas.getBoundingClientRect()
  world.aim = {
    x: ((event.clientX - bounds.left) / bounds.width) * ARENA.width,
    y: Math.min(ARENA.wallY, ((event.clientY - bounds.top) / bounds.height) * ARENA.height),
  }
}
const releaseAim = (): void => { world.aim = null }
canvas.addEventListener('pointerdown', (event) => {
  if (screen !== 'run' || world.phase !== 'playing') return
  canvas.setPointerCapture(event.pointerId)
  aimAt(event)
})
canvas.addEventListener('pointermove', (event) => { if (world.aim) aimAt(event) })
canvas.addEventListener('pointerup', releaseAim)
canvas.addEventListener('pointercancel', releaseAim)
canvas.addEventListener('contextmenu', (event) => event.preventDefault())

const cycleSpeed = (): void => { speedIndex = (speedIndex + 1) % SPEEDS.length }
find('pause').addEventListener('click', openPause)
find('speed').addEventListener('click', cycleSpeed)
find('mute').addEventListener('click', sound.toggle)
document.addEventListener('visibilitychange', () => { if (document.hidden) openPause() })
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
  if (screen === 'run' && world.phase === 'draft') {
    const choice = world.offer[Number(event.key) - 1]
    if (choice) pick(choice)
    else if (event.key === 'r') reroll()
  }
  if (event.key === 'Escape' || event.key === 'p') {
    if (screen === 'paused') resume()
    else openPause()
  }
  if (event.key === 'f') cycleSpeed()
  if (event.key === 'm') sound.toggle()
})

chooseLinkedStage()
openBase()
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js')
