import type { EnemyId, SpawnGroup, StageDef } from './types.ts'

const group = (enemy: EnemyId, count: number, start: number, gap: number): SpawnGroup => ({ enemy, count, start, gap })

export const FIRST_STAGE: StageDef = {
  name: 'The Breach',
  hpGrowth: 1.115,
  damageGrowth: 1.05,
  waves: [
    [group('husk', 8, 0, 1.3)],
    [group('husk', 12, 0, 1)],
    [group('husk', 10, 0, 1), group('skitter', 6, 5, 0.8)],
    [group('husk', 12, 0, 0.9), group('wisp', 5, 4, 1.4)],
    [group('husk', 10, 0, 1), group('warden', 1, 3, 1)],
    [group('skitter', 16, 0, 0.6), group('husk', 8, 4, 0.9)],
    [group('plate', 4, 0, 2.6), group('husk', 14, 0, 0.8)],
    [group('wisp', 10, 0, 1), group('spitter', 4, 3, 2)],
    [group('brood', 5, 0, 2.2), group('husk', 14, 2, 0.7)],
    [group('warden', 1, 0, 1), group('skitter', 14, 4, 0.7), group('plate', 3, 6, 2)],
    [group('husk', 26, 0, 0.45), group('spitter', 5, 4, 1.6)],
    [group('wisp', 14, 0, 0.8), group('brood', 5, 3, 2)],
    [group('plate', 8, 0, 1.5), group('skitter', 16, 4, 0.5)],
    [group('spitter', 9, 0, 1.2), group('husk', 20, 2, 0.5)],
    [group('warden', 2, 0, 5), group('wisp', 14, 3, 0.8)],
    [group('brood', 10, 0, 1.2), group('skitter', 18, 3, 0.5)],
    [group('plate', 10, 0, 1.2), group('wisp', 14, 2, 0.7), group('husk', 12, 5, 0.6)],
    [group('skitter', 34, 0, 0.32), group('spitter', 8, 3, 1.2)],
    [group('husk', 26, 0, 0.4), group('plate', 8, 2, 1.4), group('brood', 8, 4, 1.3)],
    [group('leviathan', 1, 0, 1), group('husk', 20, 6, 1), group('wisp', 10, 12, 1.4)],
  ],
}
