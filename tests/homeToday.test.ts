import { describe, expect, it } from 'vitest'
import { LABS, labsByField } from '../src/labs'
import { FIELDS } from '../src/lib/fields'
import {
  homeSectionOrder,
  isReturningLearner,
  selectHomeLabs,
  type HomeRecordInput,
} from '../src/lib/homeToday'

const emptyRecord: HomeRecordInput = {
  sessions: [],
  attempts: [],
  termReviews: {},
  labExperiences: {},
}

/* ---------- isReturningLearner（継続学習者の判定） ---------- */

describe('isReturningLearner（Issue #18）', () => {
  it('記録も今日の復習も無ければ初回訪問者（false）', () => {
    expect(isReturningLearner(emptyRecord, 0)).toBe(false)
  })

  it('attempts があれば継続学習者', () => {
    const record: HomeRecordInput = {
      ...emptyRecord,
      attempts: [{ questionId: 'q-soc-1', correct: true, at: '2026-12-26T00:00:00.000Z' }],
    }
    expect(isReturningLearner(record, 0)).toBe(true)
  })

  it('sessions のみでも継続学習者', () => {
    const record: HomeRecordInput = {
      ...emptyRecord,
      sessions: [{ date: '2026-12-26', fieldId: 'society', correct: 1, total: 1 }],
    }
    expect(isReturningLearner(record, 0)).toBe(true)
  })

  it('termReviews のみでも継続学習者', () => {
    const record: HomeRecordInput = {
      ...emptyRecord,
      termReviews: { 'digital-data': { confidence: 'known', lastSeen: '2026-12-26' } },
    }
    expect(isReturningLearner(record, 0)).toBe(true)
  })

  it('labExperiences のみでも継続学習者', () => {
    const record: HomeRecordInput = {
      ...emptyRecord,
      labExperiences: { [LABS[0].id]: { firstTriedAt: '2026-12-26T00:00:00.000Z' } },
    }
    expect(isReturningLearner(record, 0)).toBe(true)
  })

  it('記録が無くても今日の復習（dueCount > 0）があれば継続学習者', () => {
    expect(isReturningLearner(emptyRecord, 3)).toBe(true)
  })
})

/* ---------- homeSectionOrder（セクション表示順） ---------- */

describe('homeSectionOrder（Issue #18）', () => {
  it('記録なし → 実験グリッドが最上部の初回順序', () => {
    expect(homeSectionOrder(false)).toEqual(['labs', 'today', 'fields'])
  })

  it('記録あり → 「今日やること」が最上部の継続順序', () => {
    expect(homeSectionOrder(true)).toEqual(['today', 'labs', 'fields'])
  })
})

/* ---------- selectHomeLabs（実験カードの顔ぶれ） ---------- */

describe('selectHomeLabs（Issue #18）', () => {
  const todaysLab = LABS[0] // society 分野の実験
  const otherFieldLabs = FIELDS.filter((f) => f.id !== todaysLab.fieldId).map((f) =>
    labsByField(f.id),
  )

  it('今日の実験が先頭に維持される', () => {
    const picked = selectHomeLabs(todaysLab, otherFieldLabs, new Set())
    expect(picked[0]).toBe(todaysLab)
    expect(picked).toHaveLength(FIELDS.length)
  })

  it('未体験の実験を優先して選ぶ（体験済みの先頭は飛ばす）', () => {
    const networkLabs = labsByField('network')
    const experienced = new Set([networkLabs[0].id, networkLabs[1].id])
    const picked = selectHomeLabs(todaysLab, otherFieldLabs, experienced)
    expect(picked.find((lab) => lab.fieldId === 'network')).toBe(networkLabs[2])
  })

  it('その分野の全実験が体験済みなら従来どおり先頭にフォールバック', () => {
    const networkLabs = labsByField('network')
    const experienced = new Set(networkLabs.map((lab) => lab.id))
    const picked = selectHomeLabs(todaysLab, otherFieldLabs, experienced)
    expect(picked.find((lab) => lab.fieldId === 'network')).toBe(networkLabs[0])
  })

  it('今日の実験が他分野の候補に混ざっても重複して現れない', () => {
    /* 今日の実験の分野も含めた全分野のリストを渡しても 1枚だけ */
    const allFieldLabs = FIELDS.map((f) => labsByField(f.id))
    const picked = selectHomeLabs(todaysLab, allFieldLabs, new Set())
    expect(picked.filter((lab) => lab.id === todaysLab.id)).toHaveLength(1)
    expect(picked).toHaveLength(FIELDS.length)
  })
})
