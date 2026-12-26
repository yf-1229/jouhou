/**
 * 間隔反復の復習キュー（Issue #11）
 * - 解答ごとに次回出題日（nextDue, JST の YYYY-MM-DD）を記録し、期限が来た問題を復習キューに出す
 * - 間隔の伸縮はここで定義する定数と純粋関数に集約する（テストは tests/spacedRepetition.test.ts）
 * - 保存先は store の reviews（questionId → ReviewState）。旧形式（reviews なし）の記録もそのまま読める
 */
import { z } from 'zod'
import type { Question } from '@/content/schema'

/** 連続正解レベルごとの出題間隔（日数）。間違えたら先頭の 1 日後に戻る */
export const REVIEW_INTERVALS_DAYS: readonly number[] = [1, 3, 7]

/** 問題ごとの復習状態。level は連続正解数（不正解で 0 に戻る） */
export const reviewStateSchema = z.object({
  level: z.number().int().min(0),
  nextDue: z.string(),
})
export type ReviewState = z.infer<typeof reviewStateSchema>

/** YYYY-MM-DD に days 日を加える（JST暦で扱うため正午UTCで計算する） */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * 解答結果から次の復習状態を返す（純粋関数）
 * - 不正解: level を 0 に戻し、1日後に再出題
 * - 正解: level を 1 つ進め、3日後 → 7日後 →（上限は最後の間隔）に再出題
 */
export function nextReviewState(
  prev: ReviewState | undefined,
  correct: boolean,
  today: string,
): ReviewState {
  const level = correct ? (prev?.level ?? 0) + 1 : 0
  const days = REVIEW_INTERVALS_DAYS[Math.min(level, REVIEW_INTERVALS_DAYS.length - 1)]
  return { level, nextDue: addDays(today, days) }
}

/** 今日（today）時点で復習期限が来ているか（nextDue <= today） */
export function isReviewDue(state: ReviewState, today: string): boolean {
  return state.nextDue <= today
}

/** 復習キュー（期限が来た問題IDの集合） */
export function dueQuestionIds(
  reviews: Readonly<Record<string, ReviewState>>,
  today: string,
): Set<string> {
  const due = new Set<string>()
  for (const [id, state] of Object.entries(reviews)) {
    if (isReviewDue(state, today)) due.add(id)
  }
  return due
}

/** 復習キューに載っている問題だけを返す（コンテンツに存在する問題に限定） */
export function dueQuestions(
  questions: readonly Question[],
  reviews: Readonly<Record<string, ReviewState>>,
  today: string,
): Question[] {
  const due = dueQuestionIds(reviews, today)
  return questions.filter((q) => due.has(q.id))
}
