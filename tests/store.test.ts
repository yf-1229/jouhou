import { describe, expect, it } from 'vitest'
import {
  CORRUPT_KEY_SUFFIX,
  applyAttempt,
  emptyStore,
  loadFromStorage,
  saveToStorage,
  storeSchema,
  withTargetDate,
  type StorageLike,
} from '../src/lib/store'

/* ---------- テスト用のインメモリ localStorage ---------- */

const STORE_KEY = 'jouhou.store.v1'

function memStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  const storage: StorageLike & { data: Map<string, string> } = {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => {
      data.set(k, String(v))
    },
  }
  return storage
}

/** setItem が常に失敗するストレージ（quota 超過・プライベートモード相当） */
function failingStorage(): StorageLike {
  return {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError')
    },
  }
}

const validStoreJson = JSON.stringify({
  schemaVersion: 1,
  sessions: [{ date: '2026-12-27', fieldId: 'society', correct: 1, total: 2 }],
  attempts: [{ questionId: 'q-soc-1', correct: true, at: '2026-12-27T00:00:00.000Z' }],
  termReviews: { 'digital-data': { confidence: 'known', lastSeen: '2026-12-27' } },
  reviews: { 'q-soc-1': { level: 1, nextDue: '2026-12-30' } },
  labExperiences: { 'pivot-table': { firstTriedAt: '2026-12-27T01:00:00.000Z' } },
})

/* ---------- loadFromStorage: 破損データの退避（Issue #31） ---------- */

describe('loadFromStorage（Issue #31: 破損データの退避）', () => {
  it('正常な記録はそのまま読み込み、退避は作成しない', () => {
    const storage = memStorage({ [STORE_KEY]: validStoreJson })
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded.attempts).toHaveLength(1)
    expect(loaded.reviews['q-soc-1']).toEqual({ level: 1, nextDue: '2026-12-30' })
    expect(storage.data.has(STORE_KEY + CORRUPT_KEY_SUFFIX)).toBe(false)
    expect(storage.data.has('jouhou.store.v1.corrupt')).toBe(false)
  })

  it('キーが無いときは fallback を返し、退避も作成しない', () => {
    const storage = memStorage()
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded).toEqual(emptyStore())
    expect(storage.data.size).toBe(0)
  })

  it('JSON として壊れた記録は fallback に戻し、生文字列を jouhou.store.v1.corrupt に退避する', () => {
    const broken = '{"schemaVersion":1,"sessions":[{"date":'
    const storage = memStorage({ [STORE_KEY]: broken })
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded).toEqual(emptyStore())
    expect(storage.data.get('jouhou.store.v1.corrupt')).toBe(broken)
    expect(storage.data.get(STORE_KEY + CORRUPT_KEY_SUFFIX)).toBe(broken)
  })

  it('JSON としては正しいがスキーマに合わない記録（別バージョン等）も退避して fallback する', () => {
    const wrongShape = JSON.stringify({ schemaVersion: 2, sessions: 'oops' })
    const storage = memStorage({ [STORE_KEY]: wrongShape })
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded).toEqual(emptyStore())
    expect(storage.data.get('jouhou.store.v1.corrupt')).toBe(wrongShape)
  })

  it('退避先への書き込みが失敗しても、load 自体は fallback を返して例外を投げない', () => {
    const broken = 'not-json{{{'
    const storage = memStorage({ [STORE_KEY]: broken })
    const origSet = storage.setItem
    storage.setItem = (k, v) => {
      if (k.endsWith(CORRUPT_KEY_SUFFIX)) throw new Error('quota')
      origSet(k, v)
    }
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded).toEqual(emptyStore())
  })
})

/* ---------- loadFromStorage: 旧形式データの後方互換（Issue #31） ---------- */

describe('loadFromStorage（旧形式データの読み込み: Issue #31 + #12 choice）', () => {
  it('reviews / labExperiences / choice を欠いた旧形式（schemaVersion 1）もそのまま読み込める', () => {
    const oldJson = JSON.stringify({
      schemaVersion: 1,
      sessions: [{ date: '2026-12-25', fieldId: 'society', correct: 1, total: 2 }],
      attempts: [{ questionId: 'q-soc-1', correct: false, at: '2026-12-25T00:00:00.000Z' }],
      termReviews: { 'digital-data': { confidence: 'unsure', lastSeen: '2026-12-25' } },
    })
    const storage = memStorage({ [STORE_KEY]: oldJson })
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded.schemaVersion).toBe(1)
    expect(loaded.sessions).toHaveLength(1)
    expect(loaded.attempts).toHaveLength(1)
    expect(loaded.attempts[0]).toEqual({
      questionId: 'q-soc-1',
      correct: false,
      at: '2026-12-25T00:00:00.000Z',
    })
    expect(loaded.attempts[0].choice).toBeUndefined()
    expect(loaded.reviews).toEqual({})
    expect(loaded.labExperiences).toEqual({})
    expect(storage.data.has('jouhou.store.v1.corrupt')).toBe(false)
  })

  it('Issue #12: choice（0〜3）を持つ新形式の記録は保持して読み込める', () => {
    const json = JSON.stringify({
      schemaVersion: 1,
      sessions: [],
      attempts: [
        { questionId: 'q-net-3', correct: false, at: '2026-12-27T00:00:00.000Z', choice: 0 },
        { questionId: 'q-net-3', correct: true, at: '2026-12-27T01:00:00.000Z', choice: 1 },
      ],
      termReviews: {},
    })
    const loaded = loadFromStorage(memStorage({ [STORE_KEY]: json }), STORE_KEY, storeSchema, emptyStore())
    expect(loaded.attempts[0].choice).toBe(0)
    expect(loaded.attempts[1].choice).toBe(1)
  })

  it('Issue #12: choice が範囲外（4など）の記録はスキーマ不正として退避・fallback（旧データには無い項目なので影響なし）', () => {
    const bad = JSON.stringify({
      schemaVersion: 1,
      sessions: [],
      attempts: [{ questionId: 'q-net-3', correct: false, at: '2026-12-27T00:00:00.000Z', choice: 4 }],
      termReviews: {},
    })
    const storage = memStorage({ [STORE_KEY]: bad })
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded).toEqual(emptyStore())
    expect(storage.data.get('jouhou.store.v1.corrupt')).toBe(bad)
  })
})

/* ---------- applyAttempt: choice の記録（Issue #12） ---------- */

describe('applyAttempt（Issue #12: 選んだ選択肢の記録）', () => {
  it('choice を渡すと attempts に保存され、sessions / reviews も従来どおり更新される', () => {
    const next = applyAttempt(emptyStore(), 'network', 'q-net-3', false, '2026-12-27T00:00:00.000Z', '2026-12-27', 0)
    expect(next.attempts).toEqual([
      { questionId: 'q-net-3', correct: false, at: '2026-12-27T00:00:00.000Z', choice: 0 },
    ])
    expect(next.sessions).toEqual([{ date: '2026-12-27', fieldId: 'network', correct: 0, total: 1 }])
    expect(next.reviews['q-net-3']).toBeDefined()
  })

  it('choice を省略すると attempt に choice キーを追加しない（旧形式のまま）', () => {
    const next = applyAttempt(emptyStore(), 'network', 'q-net-3', true, '2026-12-27T00:00:00.000Z', '2026-12-27')
    expect(next.attempts[0]).toEqual({
      questionId: 'q-net-3',
      correct: true,
      at: '2026-12-27T00:00:00.000Z',
    })
    expect('choice' in next.attempts[0]).toBe(false)
    expect(next.sessions).toEqual([{ date: '2026-12-27', fieldId: 'network', correct: 1, total: 1 }])
  })
})

/* ---------- saveToStorage: 保存失敗の検知（Issue #31） ---------- */

describe('saveToStorage（Issue #31: 保存失敗の検知）', () => {
  it('保存に成功したら true を返し、値が書き込まれる', () => {
    const storage = memStorage()
    const store = emptyStore()
    expect(saveToStorage(storage, STORE_KEY, store)).toBe(true)
    expect(JSON.parse(storage.data.get(STORE_KEY)!)).toEqual(JSON.parse(JSON.stringify(store)))
  })

  it('保存に失敗したら false を返し、例外は握りつぶさず呼び出し側へ伝える', () => {
    const storage = failingStorage()
    expect(saveToStorage(storage, STORE_KEY, emptyStore())).toBe(false)
  })
})

/* ---------- targetDate（Issue #28: 目標日の後方互換と設定・解除） ---------- */

describe('targetDate（Issue #28）', () => {
  it('targetDate を持たない旧形式（schemaVersion 1）の記録もそのまま読み込める', () => {
    const oldJson = JSON.stringify({
      schemaVersion: 1,
      sessions: [],
      attempts: [],
      termReviews: {},
    })
    const storage = memStorage({ [STORE_KEY]: oldJson })
    const loaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(loaded.targetDate).toBeUndefined()
    expect(storage.data.has('jouhou.store.v1.corrupt')).toBe(false)
  })

  it('withTargetDate で有効な日付を設定でき、保存→再読込でも保持される', () => {
    const withDate = withTargetDate(emptyStore(), '2027-01-17')
    expect(withDate.targetDate).toBe('2027-01-17')
    const storage = memStorage()
    expect(saveToStorage(storage, STORE_KEY, withDate)).toBe(true)
    const reloaded = loadFromStorage(storage, STORE_KEY, storeSchema, emptyStore())
    expect(reloaded.targetDate).toBe('2027-01-17')
  })

  it('null で解除するとキー自体が消え、過去の記録（キーなし）と同じ形に戻る', () => {
    const withDate = withTargetDate(emptyStore(), '2027-01-17')
    const cleared = withTargetDate(withDate, null)
    expect(cleared.targetDate).toBeUndefined()
    expect('targetDate' in cleared).toBe(false)
    expect(cleared).toEqual(emptyStore())
  })

  it('不正な日付文字列は未設定として扱い、既存の値を解除する', () => {
    const withDate = withTargetDate(emptyStore(), '2027-01-17')
    const cleared = withTargetDate(withDate, '2027-13-40')
    expect(cleared.targetDate).toBeUndefined()
    expect('targetDate' in cleared).toBe(false)
  })

  it('未設定の記録に不正な日付文字列を渡してもキーは増えず変化しない', () => {
    const prev = emptyStore()
    expect(withTargetDate(prev, 'not-a-date')).toBe(prev)
  })

  it('未設定の記録に null を渡しても変化しない（同一インスタンスを返す）', () => {
    const prev = emptyStore()
    expect(withTargetDate(prev, null)).toBe(prev)
  })

  it('targetDate を持つ記録はエクスポート→インポート相当のラウンドトリップで保持される', () => {
    const withDate = withTargetDate(emptyStore(), '2027-01-17')
    const json = JSON.stringify(withDate)
    const reloaded = storeSchema.parse(JSON.parse(json))
    expect(reloaded.targetDate).toBe('2027-01-17')
  })
})
