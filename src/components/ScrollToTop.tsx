import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { shouldScrollToTop, type ScrollLocation } from '@/lib/scroll'

/**
 * 全ルート共通のスクロール制御（Issue #9）。
 * pathname が変わる遷移（PUSH/REPLACE）でのみ先頭へスクロールする。
 * POP（ブラウザの戻る/進む）・クエリのみの変化・ハッシュ付き遷移ではスクロールしない。
 * 問題切替（/quiz/:id 同士）は pathname 自体が変わるため、このコンポーネントで先頭へ
 * スクロールする。QuizQuestionPage 側のマウント時 scrollTo(0,0) は二重になっても害が
 * ないため残している
 */
export function ScrollToTop() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const prevRef = useRef<ScrollLocation | null>(null)

  useLayoutEffect(() => {
    const next: ScrollLocation = {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    }
    if (shouldScrollToTop(prevRef.current, next, navigationType)) {
      window.scrollTo(0, 0)
    }
    prevRef.current = next
  }, [location, navigationType])

  return null
}
