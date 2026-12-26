import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { StoreProvider, type Attempt } from '../src/lib/store'
import { filterQuestions, latestAttemptMap, statusCounts } from '../src/lib/quizFilter'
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
