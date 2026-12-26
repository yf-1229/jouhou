import { describe, expect, it } from 'vitest'
import { LABS } from '../src/labs'
import {
  labExperienceCount,
  storeSchema,
  withLabExperience,
  type Store,
} from '../src/lib/store'

/* ---------- 旧形式データの後方互換（Issue #16） ---------- */

describe('学習記録の後方互換（Issue #16: labExperiences）', () => {
  it('labExperiences の無い旧形式（jouhou.store.v1 相当）の記録もそのまま読み込める', () => {
    const oldJson = JSON.stringify({
      schemaVersion: 1,
      sessions: [{ date: '2026-12-25', fieldId: 'society', correct: 1, total: 2 }],
      attempts: [{ questionId: 'q-soc-1', correct: false, at: '2026-12-25T00:00:00.000Z' }],
      termReviews: { 'digital-data': { confidence: 'unsure', lastSeen: '2026-12-25' } },
      reviews: { 'q-soc-1': { level: 0, nextDue: '2026-12-26' } },
    })
    const parsed = storeSchema.parse(JSON.parse(oldJson))
    expect(parsed.labExperiences).toEqual({})
    expect(parsed.sessions).toHaveLength(1)
    expect(parsed.attempts).toHaveLength(1)
    expect(parsed.termReviews['digital-data'].confidence).toBe('unsure')
    expect(parsed.reviews['q-soc-1']).toEqual({ level: 0, nextDue: '2026-12-26' })
  })

  it('新形式（labExperiences あり）の記録はそのまま保持される', () => {
    const store: Store = storeSchema.parse({
      schemaVersion: 1,
      sessions: [],
      attempts: [],
      termReviews: {},
      reviews: {},
      labExperiences: { [LABS[0].id]: { firstTriedAt: '2026-12-26T00:00:00.000Z' } },
    })
    const reparsed = storeSchema.parse(JSON.parse(JSON.stringify(store)))
    expect(reparsed.labExperiences[LABS[0].id]).toEqual({ firstTriedAt: '2026-12-26T00:00:00.000Z' })
  })
})

/* ---------- withLabExperience（初回のみ記録） ---------- */

describe('withLabExperience（Issue #16）', () => {
  const base: Store = storeSchema.parse({
    schemaVersion: 1,
    sessions: [],
    attempts: [],
    termReviews: {},
    reviews: {},
  })

  it('初回は firstTriedAt を記録する', () => {
    const s1 = withLabExperience(base, LABS[0].id, '2026-12-26T01:00:00.000Z')
    expect(s1.labExperiences[LABS[0].id]).toEqual({ firstTriedAt: '2026-12-26T01:00:00.000Z' })
  })

  it('2回目以降は firstTriedAt を上書きせず、記録も増やさない', () => {
    const s1 = withLabExperience(base, LABS[0].id, '2026-12-26T01:00:00.000Z')
    const s2 = withLabExperience(s1, LABS[0].id, '2026-12-27T09:00:00.000Z')
    expect(s2.labExperiences[LABS[0].id].firstTriedAt).toBe('2026-12-26T01:00:00.000Z')
    expect(Object.keys(s2.labExperiences)).toHaveLength(1)
  })

  it('別の実験は追加で記録される', () => {
    const s1 = withLabExperience(base, LABS[0].id, '2026-12-26T01:00:00.000Z')
    const s2 = withLabExperience(s1, LABS[1].id, '2026-12-26T02:00:00.000Z')
    expect(Object.keys(s2.labExperiences).sort()).toEqual([LABS[0].id, LABS[1].id].sort())
  })
})

/* ---------- labExperienceCount（現存する実験だけを数える） ---------- */

describe('labExperienceCount（Issue #16）', () => {
  const base: Store = storeSchema.parse({
    schemaVersion: 1,
    sessions: [],
    attempts: [],
    termReviews: {},
    reviews: {},
  })

  it('記録が無ければ 0', () => {
    expect(labExperienceCount(base)).toBe(0)
  })

  it('体験済みの実験数を数える', () => {
    let s = withLabExperience(base, LABS[0].id, '2026-12-26T01:00:00.000Z')
    s = withLabExperience(s, LABS[1].id, '2026-12-26T02:00:00.000Z')
    expect(labExperienceCount(s)).toBe(2)
  })

  it('現存しない実験IDが残っていても数えず、「体験済み X / 全 Y」で X が Y を超えない', () => {
    const stale: Store = {
      ...base,
      labExperiences: {
        [LABS[0].id]: { firstTriedAt: '2026-12-26T01:00:00.000Z' },
        'lab-removed-xxx': { firstTriedAt: '2026-12-20T00:00:00.000Z' }, // 現存しないID
      },
    }
    const count = labExperienceCount(stale)
    expect(count).toBe(1)
    expect(count).toBeLessThanOrEqual(LABS.length)
  })
})
