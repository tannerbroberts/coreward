import { STAGES } from '../content/stages.ts'
import { newSave, parseSave, type Save } from '../meta/save.ts'

const SAVE_KEY = 'coreward.save'
const DAMAGED_KEY = 'coreward.save.damaged'
const FIRST_RELEASE_BEST_KEY = 'coreward.best'

const readJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const fromFirstRelease = (): Save => {
  const save = newSave()
  const best = Number(localStorage.getItem(FIRST_RELEASE_BEST_KEY) ?? 0)
  if (!(best > 0)) return save
  const stage = STAGES[0]!
  const hasWon = best > stage.waves.length
  save.runs = 1
  save.bestWave[stage.id] = Math.min(stage.waves.length, best - 1)
  if (hasWon) save.medals[stage.id] = 1
  return save
}

export const loadSave = (): Save => {
  const text = localStorage.getItem(SAVE_KEY)
  if (text === null) return fromFirstRelease()
  const save = parseSave(readJson(text))
  if (save) return save
  localStorage.setItem(DAMAGED_KEY, text)
  return newSave()
}

export const storeSave = (save: Save): void => localStorage.setItem(SAVE_KEY, JSON.stringify(save))
export const saveToCode = (save: Save): string => btoa(JSON.stringify(save))
export const saveFromCode = (code: string): Save | null => {
  try {
    return parseSave(readJson(atob(code.trim())))
  } catch {
    return null
  }
}
