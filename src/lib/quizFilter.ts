/**
 * 演習一覧の絞り込みロジック（Issue #8 + Issue #11 + Issue #17）
 * - 分野・難易度に加えて「未回答だけ」「間違えた問題だけ」「今日の復習だけ」で絞り込む
 * - 「間違えた問題」は各問題の最新の解答結果が不正解のもの（正解で上書きされれば対象外）
 * - 「今日の復習」は間隔反復の復習キュー（期限が来た問題。正解済みの問題も含む）
 * - 記録の読み取りは store の attempts / reviews（localStorage 由来）を使う。形式は変えない
 * - Issue #17: URLクエリの解析・直列化（ホワイトリスト検証つき）と、絞り込み文脈を
 *   引き継いだときの「次の問題」決定もここで純粋関数として扱う（tests/quizFilter.test.ts）
 */
import type { Question } from '@/content/schema'
import { getField, isFieldId } from './fields'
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

/* ---------- URL クエリの解析・直列化（Issue #17） ---------- */

const DIFF_VALUES: readonly (1 | 2 | 3)[] = [1, 2, 3]
const STATUS_VALUES: readonly StatusFilter[] = ['all', 'unanswered', 'wrong', 'due']

/**
 * URLのクエリ（URLSearchParams または生のクエリ文字列）からフィルタを組み立てる。
 * クエリパラメータはホワイトリストで検証し、不正な値は 'all' として無視する。
 * 一覧（QuizPage）と問題画面（QuizQuestionPage）で同じ解釈になるよう共有する。
 */
export function parseQuizFilter(params: URLSearchParams | string): QuizFilter {
  const p = typeof params === 'string' ? new URLSearchParams(params) : params
  const rawField = p.get('field') ?? 'all'
  const rawDiff = p.get('diff') ?? 'all'
  const rawStatus = p.get('status') ?? 'all'
  const diffNum = Number(rawDiff)
  return {
    field: isFieldId(rawField) ? rawField : 'all',
    diff: (DIFF_VALUES as readonly number[]).includes(diffNum) ? (diffNum as 1 | 2 | 3) : 'all',
    status: (STATUS_VALUES as readonly string[]).includes(rawStatus) ? (rawStatus as StatusFilter) : 'all',
  }
}

/**
 * フィルタをクエリ文字列に直列化する。'all' は省略する（例: '?status=due'、'?field=network&diff=2'）。
 * 文脈が無いときは空文字列を返す
 */
export function serializeQuizFilter(filter: QuizFilter): string {
  const p = new URLSearchParams()
  if (filter.field !== 'all') p.set('field', filter.field)
  if (filter.diff !== 'all') p.set('diff', String(filter.diff))
  if (filter.status !== 'all') p.set('status', filter.status)
  const q = p.toString()
  return q ? `?${q}` : ''
}

/** 絞り込み文脈があるか（field/diff/status のいずれかが 'all' でないか） */
export function hasQuizContext(filter: QuizFilter): boolean {
  return filter.field !== 'all' || filter.diff !== 'all' || filter.status !== 'all'
}

/** 絞り込み条件つきの演習一覧のパス（戻る先。文脈が無ければ '/quiz'） */
export function quizListPath(filter: QuizFilter): string {
  return `/quiz${serializeQuizFilter(filter)}`
}

/** 問題ページのパス。絞り込みクエリを引き継ぐ（文脈が無ければ '/quiz/:id' のみ） */
export function questionPath(id: string, filter: QuizFilter): string {
  return `/quiz/${id}${serializeQuizFilter(filter)}`
}

/* ---------- 絞り込み中表示の文言（Issue #17） ---------- */

const STATUS_CONTEXT_LABEL: Record<Exclude<StatusFilter, 'all'>, string> = {
  unanswered: '未回答だけ',
  wrong: '間違えた問題だけ',
  due: '今日の復習',
}

const DIFF_CONTEXT_LABEL: Record<1 | 2 | 3, string> = { 1: '★基本', 2: '★★標準', 3: '★★★やや難' }

/** 問題画面に置く「絞り込み中」チップの文言。文脈が無ければ null */
export function quizContextLabel(filter: QuizFilter): string | null {
  if (!hasQuizContext(filter)) return null
  const parts: string[] = []
  if (filter.status !== 'all') parts.push(STATUS_CONTEXT_LABEL[filter.status])
  if (filter.field !== 'all') parts.push(getField(filter.field)?.name ?? filter.field)
  if (filter.diff !== 'all') parts.push(DIFF_CONTEXT_LABEL[filter.diff])
  return `${parts.join('・')}の絞り込み中`
}

/** 「次の問題へ（…・残りN問）」ボタン内の短い呼称 */
export const STATUS_QUEUE_LABEL: Record<Exclude<StatusFilter, 'all'>, string> = {
  unanswered: '未回答',
  wrong: '間違えた問題',
  due: '今日の復習',
}

/** status キューを解き終えたときの完了メッセージ */
export const STATUS_DONE_MESSAGE: Record<Exclude<StatusFilter, 'all'>, string> = {
  unanswered: '未回答の問題をすべて解き終えました',
  wrong: '間違えた問題をすべて解き終えました',
  due: '今日の復習を解き終えました',
}

/* ---------- 一覧表示順とキュー順序（Issue #17） ---------- */

/** 一覧の表示順（「後で解く」を優先する安定ソート）。次問題キューもこの順序に合わせる */
export function sortForList<T extends { id: string }>(items: readonly T[], later: readonly string[]): T[] {
  const laterSet = new Set(later)
  return [...items].sort((a, b) => (laterSet.has(a.id) ? 0 : 1) - (laterSet.has(b.id) ? 0 : 1))
}

/* ---------- 絞り込みキュー内の「次の問題」（Issue #17） ---------- */

export type QueueNext = {
  /** 次に解く問題のID。キュー完了・次が無いときは undefined */
  nextId: string | undefined
  /** この問題の後にまだ解く問題数（次問題自体を含む）。回答後もキューに残る
   *   現在の問題（wrong を再び不正解にした場合など）も実態に合わせて含める */
  remaining: number
  /** キューを解き終えたか。現在の問題が回答後も残っている場合は false */
  done: boolean
  /** 回答後も現在の問題がキューに残っているか（status=wrong で再び不正解のときなど） */
  currentStillQueued: boolean
}

/**
 * status 絞り込み（due/wrong/unanswered）キュー内の次問題。
 * - queueBefore は回答前のキュー順序（一覧の表示順）。回答によって現在の問題が
 *   キューから外れても、回答前の順序で「現在の次の問題」を優先する
 * - 末尾まで進んだあと未消化（回答後もキューに残っている問題）があれば先頭側へ進む
 * - 自分自身（wrong を再び不正解で残った場合など）へは次問題としては戻らないが、
 *   currentStillQueued フラグで「まだキューに残っている」ことを区別できる
 */
export function nextInStatusQueue(
  queueBefore: readonly string[],
  currentId: string,
  queueAfter: ReadonlySet<string>,
): QueueNext {
  const idx = queueBefore.indexOf(currentId)
  const ordered = idx >= 0 ? [...queueBefore.slice(idx + 1), ...queueBefore.slice(0, idx)] : [...queueBefore]
  const candidates = ordered.filter((id) => id !== currentId && queueAfter.has(id))
  const currentStillQueued = queueAfter.has(currentId)
  return {
    nextId: candidates[0],
    remaining: candidates.length + (currentStillQueued ? 1 : 0),
    done: candidates.length === 0 && !currentStillQueued,
    currentStillQueued,
  }
}

/**
 * field/diff のみの絞り込みキュー内の次問題。末尾の次は条件内の先頭へ戻る（従来のループ挙動）。
 * 条件内が現在の1問だけのときは次を出さない（一覧へ戻る）
 */
export function nextInFieldDiffQueue(queue: readonly string[], currentId: string): QueueNext {
  if (queue.length <= 1) return { nextId: undefined, remaining: 0, done: true, currentStillQueued: false }
  const idx = queue.indexOf(currentId)
  const nextId = idx >= 0 ? queue[(idx + 1) % queue.length] : queue[0]
  return { nextId, remaining: queue.length - 1, done: false, currentStillQueued: false }
}
