import { CHIP_BY_ID } from '../content/chips.ts'
import { STAGE_BY_ID, STAGES, THREAT_LEVELS } from '../content/stages.ts'

export interface Save {
  version: 1
  scrap: number
  workshop: Record<string, number>
  chips: Record<string, number>
  equipped: string[]
  medals: Record<string, number>
  bestWave: Record<string, number>
  runs: number
  stage: string
  threat: number
}

export const newSave = (): Save => ({
  version: 1, scrap: 0, workshop: {}, chips: {}, equipped: [], medals: {}, bestWave: {}, runs: 0, stage: STAGES[0]!.id, threat: 0,
})

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0)
const counts = (value: unknown): Record<string, number> =>
  isRecord(value) ? Object.fromEntries(Object.entries(value).map(([key, amount]) => [key, count(amount)])) : {}

export const parseSave = (value: unknown): Save | null => {
  if (!isRecord(value) || value.version !== 1) return null
  const chips = counts(value.chips)
  const equipped = Array.isArray(value.equipped) ? value.equipped.filter((id): id is string => typeof id === 'string' && CHIP_BY_ID.has(id) && chips[id]! > 0) : []
  return {
    version: 1,
    scrap: count(value.scrap),
    workshop: counts(value.workshop),
    chips,
    equipped: [...new Set(equipped)],
    medals: counts(value.medals),
    bestWave: counts(value.bestWave),
    runs: count(value.runs),
    stage: typeof value.stage === 'string' && STAGE_BY_ID.has(value.stage) ? value.stage : STAGES[0]!.id,
    threat: Math.min(THREAT_LEVELS - 1, count(value.threat)),
  }
}
