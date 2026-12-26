import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { StoreProvider, storeSchema, type Store } from '../src/lib/store'
import { filterQuestions, latestAttemptMap, type StatusFilter } from '../src/lib/quizFilter'
import {
  REVIEW_INTERVALS_DAYS,
  addDays,
  dueQuestionIds,
  dueQuestions,
  isReviewDue,
  nextReviewState,
  type ReviewState,
} from '../src/lib/spacedRepetition'
import { todayJst } from '../src/lib/dates'
import { questions } from '../src/content/questions'
import type { Question } from '../src/content/schema'

const TODAY = '2026-12-26'

/* ---------- addDays ---------- */

describe('addDays', () => {
  it('日付を加算する（月またぎも正しく扱う）', () => {
    expect(addDays('2026-12-26', 1)).toBe('2026-12-27')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-12-26', 7)).toBe('2027-01-02')
    expect(addDays('2026-01-01', 3)).toBe('2026-01-04')
  })
})

/* ---------- nextReviewState（間隔の伸縮） ---------- */

describe('nextReviewState（Issue #11）', () => {
  it('初めて不正解なら 1日後に再出題（level 0）', () => {
    expect(nextReviewState(undefined, false, TODAY)).toEqual({ level: 0, nextDue: '2026-12-27' })
  })

  it('初めて正解なら 3日後（level 1）', () => {
    expect(nextReviewState(undefined, true, TODAY)).toEqual({ level: 1, nextDue: '2026-12-29' })
  })

  it('正解が続くと 3日後 → 7日後 と伸びる', () => {
    const s1 = nextReviewState(undefined, true, TODAY)
    const s2 = nextReviewState(s1, true, TODAY)
    expect(s2).toEqual({ level: 2, nextDue: '2027-01-02' })
  })

  it('間隔は定数の最後（7日）で頭打ちになる', () => {
    let s: ReviewState | undefined
    for (let i = 0; i < 5; i++) s = nextReviewState(s, true, TODAY)
    expect(s).toEqual({ level: 5, nextDue: addDays(TODAY, REVIEW_INTERVALS_DAYS[REVIEW_INTERVALS_DAYS.length - 1]) })
  })

  it('再度間違えたら 1日後に短く戻る', () => {
    const s = nextReviewState({ level: 3, nextDue: '2027-01-02' }, false, TODAY)
    expect(s).toEqual({ level: 0, nextDue: '2026-12-27' })
  })

  it('復習で正解すれば level が引き継がれて間隔が伸びる', () => {
    const wrong = nextReviewState(undefined, false, TODAY) // 1日後
    const reviewed = nextReviewState(wrong, true, addDays(TODAY, 1)) // 正解 → 3日後
    expect(reviewed).toEqual({ level: 1, nextDue: addDays(addDays(TODAY, 1), 3) })
  })
})

/* ---------- 期限判定 ---------- */

describe('isReviewDue / dueQuestionIds（Issue #11）', () => {
  const reviews: Record<string, ReviewState> = {
    'q-soc-1': { level: 0, nextDue: '2026-12-26' }, // 今日が期限 → 対象
    'q-soc-2': { level: 0, nextDue: '2026-12-20' }, // 期限過ぎ → 対象
    'q-net-1': { level: 1, nextDue: '2026-12-27' }, // 明日 → 対象外
  }

  it('nextDue <= 今日 なら期限が来ている', () => {
    expect(isReviewDue({ level: 0, nextDue: TODAY }, TODAY)).toBe(true)
    expect(isReviewDue({ level: 0, nextDue: '2026-12-25' }, TODAY)).toBe(true)
    expect(isReviewDue({ level: 0, nextDue: '2026-12-27' }, TODAY)).toBe(false)
  })

  it('期限が来た問題IDだけを返す', () => {
    expect([...dueQuestionIds(reviews, TODAY)].sort()).toEqual(['q-soc-1', 'q-soc-2'])
  })

  it('コンテンツに存在する問題だけが復習キューに載る', () => {
    const all = { ...reviews, 'q-xxx-unknown': { level: 0, nextDue: TODAY } }
    const due = dueQuestions(questions, all, TODAY)
    expect(due.map((q) => q.id).sort()).toEqual(['q-soc-1', 'q-soc-2'])
    expect(due.every((q) => questions.some((x) => x.id === q.id))).toBe(true)
  })
})

/* ---------- 旧形式データの後方互換 ---------- */

describe('学習記録の後方互換（Issue #11）', () => {
  it('reviews の無い旧形式（schemaVersion 1）の記録もそのまま読み込める', () => {
    const oldJson = JSON.stringify({
      schemaVersion: 1,
      sessions: [{ date: '2026-12-25', fieldId: 'society', correct: 1, total: 2 }],
      attempts: [{ questionId: 'q-soc-1', correct: false, at: '2026-12-25T00:00:00.000Z' }],
      termReviews: {},
    })
    const parsed = storeSchema.parse(JSON.parse(oldJson))
    expect(parsed.reviews).toEqual({})
    expect(parsed.attempts).toHaveLength(1)
    expect(parsed.sessions).toHaveLength(1)
  })

  it('旧形式のエクスポート（reviews なし）を新スキーマにインポートしても記録が消えない', () => {
    const oldExport = JSON.stringify({
      schemaVersion: 1,
      sessions: [{ date: '2026-12-25', fieldId: 'network', correct: 2, total: 3 }],
      attempts: [
        { questionId: 'q-net-1', correct: true, at: '2026-12-25T01:00:00.000Z' },
        { questionId: 'q-net-2', correct: false, at: '2026-12-25T02:00:00.000Z' },
      ],
      termReviews: { 'digital-data': { confidence: 'unsure', lastSeen: '2026-12-25' } },
    })
    const parsed = storeSchema.parse(JSON.parse(oldExport))
    expect(parsed.schemaVersion).toBe(1)
    expect(parsed.attempts.map((a) => a.questionId)).toEqual(['q-net-1', 'q-net-2'])
    expect(parsed.termReviews['digital-data'].confidence).toBe('unsure')
    expect(parsed.reviews).toEqual({})
  })

  it('新形式（reviews あり）の記録はそのまま保持される', () => {
    const store: Store = storeSchema.parse({
      schemaVersion: 1,
      sessions: [],
      attempts: [],
      termReviews: {},
      reviews: { 'q-soc-1': { level: 2, nextDue: '2027-01-02' } },
    })
    const reparsed = storeSchema.parse(JSON.parse(JSON.stringify(store)))
    expect(reparsed.reviews['q-soc-1']).toEqual({ level: 2, nextDue: '2027-01-02' })
  })
})

/* ---------- 絞り込みへの反映 ---------- */

const makeQuestion = (id: string): Question => ({
  id,
  fieldId: 'society',
  difficulty: 1,
  text: `${id} の問題文`,
  choices: ['a', 'b', 'c', 'd'],
  answerIndex: 0,
  explanation: '解説',
})

describe('filterQuestions の status=due（Issue #11）', () => {
  const qs = [makeQuestion('q-a'), makeQuestion('q-b'), makeQuestion('q-c')]
  const latest = latestAttemptMap([
    { questionId: 'q-a', correct: false, at: '2026-12-26T00:00:00.000Z' },
    { questionId: 'q-b', correct: true, at: '2026-12-26T00:00:00.000Z' },
  ])

  it('復習キュー（dueIds）に入っている問題だけを返す', () => {
    const due = new Set(['q-a', 'q-b'])
    const out = filterQuestions(qs, { field: 'all', diff: 'all', status: 'due' as StatusFilter }, latest, due)
    expect(out.map((q) => q.id)).toEqual(['q-a', 'q-b'])
  })

  it('dueIds 未指定なら 0件（後方互換: 第4引数は省略可能）', () => {
    const out = filterQuestions(qs, { field: 'all', diff: 'all', status: 'due' as StatusFilter }, latest)
    expect(out).toEqual([])
  })

  it('分野・難易度フィルタと併用できる', () => {
    const due = new Set(['q-a', 'q-b'])
    const out = filterQuestions(qs, { field: 'society', diff: 1, status: 'due' as StatusFilter }, latest, due)
    expect(out.map((q) => q.id)).toEqual(['q-a', 'q-b'])
  })

  it('status=wrong とは独立に動く（最新不正解だが期限前の問題は due に含めない）', () => {
    const due = new Set(['q-b']) // q-a は不正解だが復習期限前
    const wrong = filterQuestions(qs, { field: 'all', diff: 'all', status: 'wrong' }, latest)
    const dueOut = filterQuestions(qs, { field: 'all', diff: 'all', status: 'due' as StatusFilter }, latest, due)
    expect(wrong.map((q) => q.id)).toEqual(['q-a'])
    expect(dueOut.map((q) => q.id)).toEqual(['q-b'])
  })
})

/* ---------- 画面への反映（実ルーティング + localStorage stub） ---------- */

/** node 環境で localStorage を差し替える（StoreProvider の初期読み込みに使う） */
function stubLocalStorage(initial: Record<string, string>): () => void {
  const mem = new Map(Object.entries(initial))
  const stub = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: stub, configurable: true, writable: true })
  return () => {
    delete (globalThis as Record<string, unknown>).localStorage
  }
}

const renderAt = (path: string) =>
  renderToStaticMarkup(
    createElement(
      StoreProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
    ),
  )

/** SSR のテキストノード区切りコメントを除いてから文字列比較する */
const stripComments = (html: string) => html.replace(/<!-- -->/g, '')

describe('復習キューの画面反映（Issue #11）', () => {
  const today = todayJst()
  const storeWithDueReview = JSON.stringify({
    schemaVersion: 1,
    sessions: [{ date: today, fieldId: 'society', correct: 0, total: 1 }],
    attempts: [{ questionId: 'q-soc-1', correct: false, at: new Date().toISOString() }],
    termReviews: {},
    reviews: {
      'q-soc-1': { level: 0, nextDue: today }, // 今日が期限
      'q-net-1': { level: 1, nextDue: addDays(today, 3) }, // 期限前
    },
  })

  it('ホームに「今日の復習 N問」が表示され、復習キューへのリンクがある', () => {
    const restore = stubLocalStorage({ 'jouhou.store.v1': storeWithDueReview })
    try {
      const html = stripComments(renderAt('/'))
      expect(html).toContain('今日の復習')
      expect(html).toContain('今日の復習 1問')
      expect(html).toContain('/quiz?status=due')
    } finally {
      restore()
    }
  })

  it('復習が無いときはホームに「今日の復習はありません」と表示される', () => {
    const restore = stubLocalStorage({
      'jouhou.store.v1': JSON.stringify({
        schemaVersion: 1,
        sessions: [],
        attempts: [],
        termReviews: {},
        reviews: { 'q-net-1': { level: 1, nextDue: addDays(today, 3) } },
      }),
    })
    try {
      const html = stripComments(renderAt('/'))
      expect(html).toContain('今日の復習はありません')
    } finally {
      restore()
    }
  })

  it('/quiz?status=due で期限が来た問題だけが一覧に出る', () => {
    const restore = stubLocalStorage({ 'jouhou.store.v1': storeWithDueReview })
    try {
      const html = stripComments(renderAt('/quiz?status=due'))
      expect(html).toContain('今日の復習（1）')
      expect(html).toContain('/quiz/q-soc-1')
      expect(html).not.toContain('/quiz/q-net-1"')
      expect(html).toContain('1問あります')
    } finally {
      restore()
    }
  })

  it('/quiz?status=wrong（Issue #8）の絞り込みは変わらず動く', () => {
    const restore = stubLocalStorage({ 'jouhou.store.v1': storeWithDueReview })
    try {
      const html = stripComments(renderAt('/quiz?status=wrong'))
      expect(html).toContain('間違えた問題だけ（1）')
      expect(html).toContain('/quiz/q-soc-1')
    } finally {
      restore()
    }
  })

  it('/records に今日の復習への導線がある', () => {
    const restore = stubLocalStorage({ 'jouhou.store.v1': storeWithDueReview })
    try {
      const html = stripComments(renderAt('/records'))
      expect(html).toContain('/quiz?status=due')
      expect(html).toContain('今日の復習を解く（1問）')
      expect(html).toContain('/quiz?status=wrong')
    } finally {
      restore()
    }
  })
})
