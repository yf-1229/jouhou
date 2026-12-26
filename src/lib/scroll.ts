/**
 * ルート遷移時のスクロール制御（Issue #9）
 * - ページ（pathname）が変わる遷移では先頭へスクロールする
 * - ブラウザの戻る/進む（POP）ではスクロールしない（ブラウザの復元を尊重）
 * - 同じ pathname でクエリだけ変わる場合（演習フィルタ切替など）はスクロールしない
 * - ハッシュ付き遷移ではスクロールしない（アンカーを尊重）
 * - 判定は純粋関数に切り出し、単体テストは tests/scroll.test.ts
 */

export type ScrollLocation = {
  pathname: string
  search: string
  hash: string
}

export type ScrollNavigationType = 'PUSH' | 'POP' | 'REPLACE'

/** 遷移でページ先頭へスクロールするかを判定する（純粋関数） */
export function shouldScrollToTop(
  prev: ScrollLocation | null,
  next: ScrollLocation,
  navigationType: ScrollNavigationType,
): boolean {
  /* 初回表示はブラウザのスクロール復元に任せる */
  if (prev === null) return false
  /* 戻る/進むでは強制的に先頭へ戻さない */
  if (navigationType === 'POP') return false
  /* ハッシュ付き遷移はアンカーを尊重する */
  if (next.hash) return false
  /* pathname が変わる遷移（PUSH/REPLACE）だけ先頭へスクロールする。
     同じ pathname でクエリのみ変わる場合はスクロールしない */
  return prev.pathname !== next.pathname
}
