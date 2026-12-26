/**
 * 演習一覧の絞り込みロジック（Issue #8 + Issue #11）
 * - 分野・難易度に加えて「未回答だけ」「間違えた問題だけ」「今日の復習だけ」で絞り込む
 * - 「間違えた問題」は各問題の最新の解答結果が不正解のもの（正解で上書きされれば対象外）
 * - 「今日の復習」は間隔反復の復習キュー（期限が来た問題。正解済みの問題も含む）
 * - 記録の読み取りは store の attempts / reviews（localStorage 由来）を使う。形式は変えない
 */
import type { Question } from '@/content/schema'
import type { Attempt } from './store'

export type StatusFilter = 'all' | 'unanswered' | 'wrong' | 'due'

export type QuizFilter = {
  field: 'all' | Question['fieldId']
  diff: 'all' | 1 | 2 | 3
  status: StatusFilter
}

/** 各問題の最新の解答結果（true=正解 / false=不正解）のマップを作る */
export function latestAttemptMap(attempts: readonly Attempt[]): Map<string, boolean> {
  const latest = new Map<string, boolean>()
  for (const a of attempts) latest.set(a.questionId, a.correct)
  return latest
}

/** 未回答 / 最新が不正解 の件数を数える */
export function statusCounts(
  questions: readonly Question[],
  latest: ReadonlyMap<string, boolean>,
): { unanswered: number; wrong: number } {
  let unanswered = 0
  let wrong = 0
  for (const q of questions) {
    const answered = latest.get(q.id)
    if (answered == null) unanswered++
    else if (!answered) wrong++
  }
  return { unanswered, wrong }
}

/** フィルタ条件に合う問題だけを返す（分野・難易度・記録状態のすべてを満たすもの）。
 *  status='due' のときは dueIds（復習キューの問題ID集合）が必要。省略時は0件扱い */
export function filterQuestions(
  questions: readonly Question[],
  filter: QuizFilter,
  latest: ReadonlyMap<string, boolean>,
  dueIds?: ReadonlySet<string>,
): Question[] {
  return questions.filter((q) => {
    if (filter.field !== 'all' && q.fieldId !== filter.field) return false
    if (filter.diff !== 'all' && q.difficulty !== filter.diff) return false
    if (filter.status === 'unanswered' && latest.has(q.id)) return false
    if (filter.status === 'wrong' && latest.get(q.id) !== false) return false
    if (filter.status === 'due' && !dueIds?.has(q.id)) return false
    return true
  })
}
