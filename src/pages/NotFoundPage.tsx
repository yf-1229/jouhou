import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './NotFoundPage.module.css'

/**
 * 404画面。存在しないパスや、存在しないIDの詳細ページで表示する。
 * 以前は無言で一覧へリダイレクトしていたため、リンク切れやURLの誤りに気づけなかった（Issue #6）。
 */
export default function NotFoundPage() {
  usePageTitle('ページが見つかりません')
  return (
    <>
      <TopAppBar title="ページが見つかりません" backTo="/" />
      <div className={`${ui.page} ${s.page}`}>
        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="notfound-heading">
          <p className={s.code} aria-hidden="true">
            404
          </p>
          <h2 className={ui.sectionTitle} id="notfound-heading">
            お探しのページは見つかりませんでした
          </h2>
          <p className={s.message}>
            URLが変更されたか、アドレスの入力が間違っている可能性があります。以下のページからお探しください。
          </p>
          <nav className={s.links} aria-label="サイト内の主なページ">
            <Link to="/fields" className={`${ui.primaryBtn} ${ui.fullWidth}`}>
              分野一覧からさがす
            </Link>
            <Link to="/quiz" className={`${ui.subtleBtn} ${ui.fullWidth}`}>
              演習問題へ
            </Link>
            <Link to="/labs" className={`${ui.subtleBtn} ${ui.fullWidth}`}>
              実験ラボへ
            </Link>
            <Link to="/terms" className={`${ui.subtleBtn} ${ui.fullWidth}`}>
              用語集へ
            </Link>
          </nav>
        </section>
      </div>
    </>
  )
}
