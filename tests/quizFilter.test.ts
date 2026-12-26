import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { StoreProvider, type Attempt } from '../src/lib/store'
import {
  filterQuestions,
  latestAttemptMap,
  nextInFieldDiffQueue,
  nextInStatusQueue,
  parseQuizFilter,
  questionPath,
  quizListPath,
  serializeQuizFilter,
  sortForList,
  statusCounts,
} from '../src/lib/quizFilter'
import type { Question } from '../src/content/schema'

/* ---------- テスト用の問題データ ---------- */

const makeQuestion = (id: string, fieldId: Question['fieldId'], difficulty: 1 | 2 | 3): Question => ({
  id,
  fieldId,
  difficulty,
  text: `${id} の問題文`,
  choices: ['a', 'b', 'c', 'd'],
  answerIndex: 0,
  explanation: '解説',
})

const QUESTIONS: Question[] = [
  makeQuestion('q-1', 'society', 1),
  makeQuestion('q-2', 'society', 2),
  makeQuestion('q-3', 'network', 1),
  makeQuestion('q-4', 'programming', 3),
]

const attempt = (questionId: string, correct: boolean, at = '2026-12-25T00:00:00.000Z'): Attempt => ({
  questionId,
  correct,
  at,
})

describe('latestAttemptMap（Issue #8）', () => {
  it('各問題の最新の解答結果を返す（後の記録で上書きされる）', () => {
    const latest = latestAttemptMap([
      attempt('q-1', false, '2026-12-20T00:00:00.000Z'),
      attempt('q-1', true, '2026-12-25T00:00:00.000Z'),
      attempt('q-2', false),
    ])
    expect(latest.get('q-1')).toBe(true)
    expect(latest.get('q-2')).toBe(false)
    expect(latest.has('q-3')).toBe(false)
  })
})

describe('statusCounts（Issue #8）', () => {
  it('未回答と間違えた問題（最新が不正解）の件数を数える', () => {
    const latest = latestAttemptMap([attempt('q-1', true), attempt('q-2', false), attempt('q-2', false)])
    expect(statusCounts(QUESTIONS, latest)).toEqual({ unanswered: 2, wrong: 1 })
  })

  it('不正解のあと正解なら「間違えた問題」に含めない', () => {
    const latest = latestAttemptMap([attempt('q-2', false), attempt('q-2', true)])
    expect(statusCounts(QUESTIONS, latest).wrong).toBe(0)
  })
})

describe('filterQuestions（Issue #8）', () => {
  const latest = latestAttemptMap([attempt('q-1', true), attempt('q-2', false)])

  it('status=all は記録状態を絞り込まない', () => {
    const out = filterQuestions(QUESTIONS, { field: 'all', diff: 'all', status: 'all' }, latest)
    expect(out.map((q) => q.id)).toEqual(['q-1', 'q-2', 'q-3', 'q-4'])
  })

  it('status=unanswered は未回答の問題だけを返す', () => {
    const out = filterQuestions(QUESTIONS, { field: 'all', diff: 'all', status: 'unanswered' }, latest)
    expect(out.map((q) => q.id)).toEqual(['q-3', 'q-4'])
  })

  it('status=wrong は最新が不正解の問題だけを返す', () => {
    const out = filterQuestions(QUESTIONS, { field: 'all', diff: 'all', status: 'wrong' }, latest)
    expect(out.map((q) => q.id)).toEqual(['q-2'])
  })

  it('分野・難易度フィルタと併用できる', () => {
    const byField = filterQuestions(QUESTIONS, { field: 'society', diff: 'all', status: 'wrong' }, latest)
    expect(byField.map((q) => q.id)).toEqual(['q-2'])
    const byDiff = filterQuestions(QUESTIONS, { field: 'all', diff: 1, status: 'unanswered' }, latest)
    expect(byDiff.map((q) => q.id)).toEqual(['q-3'])
    const combined = filterQuestions(QUESTIONS, { field: 'society', diff: 2, status: 'wrong' }, latest)
    expect(combined.map((q) => q.id)).toEqual(['q-2'])
  })

  it('条件に合う問題がないときは空配列を返す', () => {
    const out = filterQuestions(QUESTIONS, { field: 'data', diff: 'all', status: 'wrong' }, latest)
    expect(out).toEqual([])
  })
})

/* ---------- 画面への反映（実ルーティングで確認） ---------- */

const renderAt = (path: string) =>
  renderToStaticMarkup(
    createElement(
      StoreProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
    ),
  )

describe('演習一覧の記録フィルタ（Issue #8）', () => {
  it('/quiz に「未回答だけ」「間違えた問題だけ」の選択肢があり件数が表示される', () => {
    const html = renderAt('/quiz')
    expect(html).toContain('未回答だけ')
    expect(html).toContain('間違えた問題だけ')
  })

  it('/quiz?status=wrong で「間違えた問題だけ」が選択状態になる', () => {
    const html = renderAt('/quiz?status=wrong')
    expect(html).toContain('aria-checked="true"')
    // 選択中の文言（件数つきラベル）が含まれる
    expect(html).toContain('間違えた問題だけ（')
  })

  it('/quiz?status=unanswered で空状態の文言ではなく一覧が出る', () => {
    const html = renderAt('/quiz?status=unanswered')
    expect(html).toContain('未回答だけ（')
  })

  it('/records から間違えた問題一覧（フィルタ適用）へのリンクがある', () => {
    const html = renderAt('/records')
    expect(html).toContain('/quiz?status=wrong')
    expect(html).toContain('間違えた問題を復習する')
  })
})

/* ---------- URLクエリの解析・直列化（Issue #17） ---------- */

describe('parseQuizFilter（Issue #17）', () => {
  it('正常値を読み取る（URLSearchParams と生文字列の両方）', () => {
    const expected = { field: 'network', diff: 2, status: 'due' } as const
    expect(parseQuizFilter(new URLSearchParams('field=network&diff=2&status=due'))).toEqual(expected)
    expect(parseQuizFilter('?field=network&diff=2&status=due')).toEqual(expected)
  })

  it('空ならすべて all', () => {
    expect(parseQuizFilter('')).toEqual({ field: 'all', diff: 'all', status: 'all' })
    expect(parseQuizFilter(new URLSearchParams())).toEqual({ field: 'all', diff: 'all', status: 'all' })
  })

  it('field の不正値は all にフォールバックする', () => {
    expect(parseQuizFilter('field=unknown').field).toBe('all')
    expect(parseQuizFilter('field=').field).toBe('all')
  })

  it('diff の不正値（範囲外・数値でない）は all にフォールバックする', () => {
    expect(parseQuizFilter('diff=9').diff).toBe('all')
    expect(parseQuizFilter('diff=0').diff).toBe('all')
    expect(parseQuizFilter('diff=abc').diff).toBe('all')
    expect(parseQuizFilter('diff=').diff).toBe('all')
  })

  it('status の不正値は all にフォールバックする', () => {
    expect(parseQuizFilter('status=hoge').status).toBe('all')
    expect(parseQuizFilter('status=').status).toBe('all')
    /* 大文字小文字も区別する（ホワイトリスト一致のみ有効） */
    expect(parseQuizFilter('status=DUE').status).toBe('all')
  })

  it('未知のパラメータは無視する', () => {
    expect(parseQuizFilter('status=due&foo=bar&redirect=https://example.com')).toEqual({
      field: 'all',
      diff: 'all',
      status: 'due',
    })
  })
})

describe('serializeQuizFilter（Issue #17）', () => {
  it("'all' は省略する", () => {
    expect(serializeQuizFilter({ field: 'all', diff: 'all', status: 'all' })).toBe('')
    expect(serializeQuizFilter({ field: 'all', diff: 'all', status: 'due' })).toBe('?status=due')
    expect(serializeQuizFilter({ field: 'network', diff: 'all', status: 'all' })).toBe('?field=network')
    expect(serializeQuizFilter({ field: 'all', diff: 3, status: 'all' })).toBe('?diff=3')
    expect(serializeQuizFilter({ field: 'society', diff: 2, status: 'wrong' })).toBe(
      '?field=society&diff=2&status=wrong',
    )
  })

  it('parse と往復する', () => {
    const filters = [
      { field: 'all', diff: 'all', status: 'all' },
      { field: 'network', diff: 2, status: 'due' },
      { field: 'society', diff: 1, status: 'unanswered' },
    ] as const
    for (const f of filters) {
      expect(parseQuizFilter(serializeQuizFilter(f))).toEqual(f)
    }
  })
})

describe('questionPath / quizListPath（Issue #17）', () => {
  const all = { field: 'all', diff: 'all', status: 'all' } as const
  const due = { field: 'all', diff: 'all', status: 'due' } as const

  it('文脈が無ければクエリを付けない', () => {
    expect(questionPath('q-1', all)).toBe('/quiz/q-1')
    expect(quizListPath(all)).toBe('/quiz')
  })

  it('文脈のクエリを引き継ぐ', () => {
    expect(questionPath('q-1', due)).toBe('/quiz/q-1?status=due')
    expect(quizListPath(due)).toBe('/quiz?status=due')
    expect(questionPath('q-2', { field: 'network', diff: 2, status: 'wrong' })).toBe(
      '/quiz/q-2?field=network&diff=2&status=wrong',
    )
  })
})

/* ---------- キュー内の次問題（Issue #17） ---------- */

describe('nextInStatusQueue（Issue #17）', () => {
  it('due で回答後に現在が外れた通常ケース: 回答前順序の次と残数を返す', () => {
    const out = nextInStatusQueue(['q-1', 'q-2', 'q-3'], 'q-1', new Set(['q-2', 'q-3']))
    expect(out).toEqual({ nextId: 'q-2', remaining: 2, done: false, currentStillQueued: false })
  })

  it('wrong で再び不正解: 現在がキューに残る（残数に含める・完了にしない）', () => {
    const out = nextInStatusQueue(['q-1', 'q-2'], 'q-1', new Set(['q-1', 'q-2']))
    expect(out).toEqual({ nextId: 'q-2', remaining: 2, done: false, currentStillQueued: true })
  })

  it('wrong で再び不正解かつ他に無い: 次なし・残り1（現在のみ）・未完了', () => {
    const out = nextInStatusQueue(['q-1'], 'q-1', new Set(['q-1']))
    expect(out).toEqual({ nextId: undefined, remaining: 1, done: false, currentStillQueued: true })
  })

  it('途中から始めて未消化が先頭側に残る: 末尾のあと先頭へ戻る', () => {
    const out = nextInStatusQueue(['q-1', 'q-2', 'q-3'], 'q-2', new Set(['q-1', 'q-3']))
    expect(out).toEqual({ nextId: 'q-3', remaining: 2, done: false, currentStillQueued: false })
    const wrap = nextInStatusQueue(['q-1', 'q-2', 'q-3'], 'q-3', new Set(['q-1', 'q-2']))
    expect(wrap).toEqual({ nextId: 'q-1', remaining: 2, done: false, currentStillQueued: false })
  })

  it('キュー完了: 次なし・残り0・done', () => {
    const out = nextInStatusQueue(['q-1'], 'q-1', new Set())
    expect(out).toEqual({ nextId: undefined, remaining: 0, done: true, currentStillQueued: false })
  })
})

describe('nextInFieldDiffQueue（Issue #17）', () => {
  it('次の問題へ進む（残りは次を含む件数）', () => {
    expect(nextInFieldDiffQueue(['a', 'b', 'c'], 'a')).toEqual({
      nextId: 'b',
      remaining: 2,
      done: false,
      currentStillQueued: false,
    })
  })

  it('末尾の次は先頭へ戻る（wrap）', () => {
    expect(nextInFieldDiffQueue(['a', 'b', 'c'], 'c').nextId).toBe('a')
  })

  it('1問だけなら次なし・完了扱い', () => {
    expect(nextInFieldDiffQueue(['a'], 'a')).toEqual({
      nextId: undefined,
      remaining: 0,
      done: true,
      currentStillQueued: false,
    })
  })
})

describe('sortForList（Issue #17）', () => {
  it('「後で解く」を優先し、それ以外は元の順序を保つ安定ソート', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]
    expect(sortForList(items, ['c']).map((x) => x.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(sortForList(items, []).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(sortForList(items, ['d', 'b']).map((x) => x.id)).toEqual(['b', 'd', 'a', 'c'])
  })
})
