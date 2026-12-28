/**
 * 目標日（試験日）からの逆算ロジック（Issue #28）。
 * - 日数計算は JST の日付境界（YYYY-MM-DD の暦日）で行う
 * - すべて純粋関数として切り出し、tests/targetDate.test.ts で単体テストする
 * - localStorage の記録形式（jouhou.store.v1）には依存しない
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * 目標日の文字列を検証する。
 * YYYY-MM-DD 形式で実在する暦日のときだけ正規化した文字列を返し、
 * それ以外（不正な文字列・存在しない日付・null/空）は null（未設定扱い）を返す。
 */
export function parseTargetDate(raw: string | null | undefined): string | null {
  if (raw == null) return null
  const m = DATE_RE.exec(raw.trim())
  if (!m) return null
  const [, y, mo, d] = m
  const date = new Date(`${y}-${mo}-${d}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return null
  if (
    date.getUTCFullYear() !== Number(y) ||
    date.getUTCMonth() !== Number(mo) - 1 ||
    date.getUTCDate() !== Number(d)
  ) {
    return null
  }
  return `${y}-${mo}-${d}`
}

/** YYYY-MM-DD の暦日を「日番号」（UTC 正午基準の通し番号）に変換する。JST の日付境界での差分計算用 */
function dayNumber(date: string): number {
  return Math.round(new Date(`${date}T12:00:00Z`).getTime() / 86400000)
}

/** 目標日までの残り日数（当日は 0、過去日は負数） */
export function daysUntilTarget(targetDate: string, today: string): number {
  return dayNumber(targetDate) - dayNumber(today)
}

/**
 * 今日のペース（1日に解く目安の問題数）。
 * - 未回答0問なら 0
 * - 残り日数が 0 以下（当日・過去日）のときは残りをすべて今日やる想定で unanswered をそのまま返す
 *   （ゼロ除算・負数にならない安全な表示）
 * - それ以外は切り上げ（端数が出ても「今日やる分」が足りなくならないようにする）
 */
export function pacePerDay(unanswered: number, daysLeft: number): number {
  if (unanswered <= 0) return 0
  if (daysLeft <= 0) return unanswered
  return Math.ceil(unanswered / daysLeft)
}

/** ホームに表示する逆算の結果 */
export type TargetDatePlan = {
  targetDate: string
  /** 残り日数（当日 0、過去日は負数） */
  daysLeft: number
  unanswered: number
  pacePerDay: number
}

/**
 * 目標日・今日・未回答数から逆算プランを組み立てる。
 * 目標日が未設定または不正な文字列のときは null（ホームには従来表示のまま何も出さない）。
 */
export function targetDatePlan(input: {
  targetDate: string | null | undefined
  today: string
  unanswered: number
}): TargetDatePlan | null {
  const target = parseTargetDate(input.targetDate)
  if (target == null) return null
  const daysLeft = daysUntilTarget(target, input.today)
  const unanswered = Math.max(0, Math.floor(input.unanswered))
  return { targetDate: target, daysLeft, unanswered, pacePerDay: pacePerDay(unanswered, daysLeft) }
}

/**
 * ホームの表示文言「試験まであと○日／未回答○問／今日は○問ペース」。
 * 過去日は「あと0日」と表示し、負数の日数を見せない。
 */
export function formatTargetPlan(plan: TargetDatePlan): string {
  const days = Math.max(0, plan.daysLeft)
  return `試験まであと${days}日／未回答${plan.unanswered}問／今日は${plan.pacePerDay}問ペース`
}
