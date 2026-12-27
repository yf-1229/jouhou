/**
 * 誤答パターン診断（Issue #12）の純粋関数群。
 * - attempts のうち「choice が記録されている不正解」だけを対象に、問題の choiceTags を集計する
 * - 同一タグが minCount（既定2）回以上現れたものを「つまずきパターン」とみなし、
 *   件数降順（同数ならタグID昇順で決定論的に）Top top（既定3）件を返す
 * - 未知の questionId・タグなし・未知のタグIDは無視する
 * - 集計は全期間対象（直近限定はしない。choice は新規記録分からしか取れないため母数が小さく、
 *   直近N件に絞ると有意なパターンが出にくい。単純さを優先。impl-log 参照）
 */
import type { Question } from '@/content/schema'
import { misconceptionTagById } from '@/content/misconceptionTags'
import type { Attempt } from './store'

/** 「つまずきパターン」とみなす最小の出現回数 */
export const MISCONCEPTION_MIN_COUNT = 2
/** 返却するパターンの最大件数 */
export const MISCONCEPTION_TOP_N = 3

export type MisconceptionPattern = {
  tagId: string
  /** 学習者向けラベル（「〜でつまずいている」診断文に使う） */
  label: string
  description: string
  /** 集計対象の誤答のうち、このタグが付いたものの回数 */
  count: number
  /** 関連実験ID（/labs/{id} への誘導に使う） */
  labIds: string[]
}

/**
 * 解答履歴と問題データから、つまずきパターン TopN を返す。
 * choice が無い旧記録・正解・タグの無い選択肢は集計対象外。
 */
export function diagnoseMisconceptions(
  attempts: readonly Attempt[],
  questions: readonly Question[],
  opts: { minCount?: number; top?: number } = {},
): MisconceptionPattern[] {
  const minCount = opts.minCount ?? MISCONCEPTION_MIN_COUNT
  const top = opts.top ?? MISCONCEPTION_TOP_N
  const questionById = new Map(questions.map((q) => [q.id, q]))
  const counts = new Map<string, number>()
  for (const a of attempts) {
    if (a.correct || a.choice == null) continue
    const q = questionById.get(a.questionId)
    const tagId = q?.choiceTags?.[a.choice]
    if (!tagId || !misconceptionTagById(tagId)) continue
    counts.set(tagId, (counts.get(tagId) ?? 0) + 1)
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= minCount)
    .sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0))
    .slice(0, Math.max(0, top))
    .map(([tagId, count]) => {
      const tag = misconceptionTagById(tagId)!
      return { tagId, label: tag.label, description: tag.description, count, labIds: tag.labIds }
    })
}

/**
 * タグが付けられる不正解（choice 有り・問題に choiceTags があり・タグがマスタに実在）の件数。
 * 記録画面の空状態の出し分けに使う（「まだ診断できる誤答がない」のか「まだ2回未満」なのか）。
 */
export function countTaggedWrongAttempts(
  attempts: readonly Attempt[],
  questions: readonly Question[],
): number {
  const questionById = new Map(questions.map((q) => [q.id, q]))
  let n = 0
  for (const a of attempts) {
    if (a.correct || a.choice == null) continue
    const tagId = questionById.get(a.questionId)?.choiceTags?.[a.choice]
    if (tagId && misconceptionTagById(tagId)) n++
  }
  return n
}
