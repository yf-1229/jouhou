/**
 * 分野別正答率の表示用データ（Issue #15）
 * - 正答率%・バー幅・aria-label を単一の集計結果から生成する純粋関数
 * - 分母は必ず total（correct ではない）。丸めた pct と aria-label の数値が一致する
 * - 単体テストは tests/accuracy.test.ts
 */

export type AccuracyView = {
  /** 正答率（%）。データなしのときは null */
  pct: number | null
  /** バーの幅（%）。データなしのときは 0 */
  widthPct: number
  /** 行右端の数値表示（'60%' または '—'） */
  valueText: string
  /** role="img" のバーに付ける aria-label */
  ariaLabel: string
}

/** { correct, total } と分野名から、表示に使う正答率まわりの文言・数値をまとめて返す */
export function accuracyView(fieldName: string, a: { correct: number; total: number }): AccuracyView {
  if (a.total <= 0) {
    return {
      pct: null,
      widthPct: 0,
      valueText: '—',
      ariaLabel: `${fieldName}の正答率はデータなし`,
    }
  }
  const pct = Math.round((a.correct / a.total) * 100)
  return {
    pct,
    widthPct: pct,
    valueText: `${pct}%`,
    ariaLabel: `${fieldName}の正答率は${pct}%（${a.total}問中${a.correct}問正答）`,
  }
}
