import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { articles } from '@/content/articles'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './ArticlesPage.module.css'

export default function ArticlesPage() {
  usePageTitle('対策記事')

  return (
    <>
      <TopAppBar title="対策記事" />
      <div className={`${ui.page} ${s.page}`}>
        <p className={ui.lead}>
          共通テスト「情報I」に向けた対策記事の一覧です。実験・演習・用語とあわせて活用してください。
        </p>
        <div className={ui.stack}>
          {articles.map((a) => (
            <Link key={a.slug} to={`/articles/${a.slug}`} className={ui.rowLink}>
              <span className={ui.rowMain}>
                <span className={s.meta}>
                  <span className={ui.chip}>{a.publishedAt}</span>
                </span>
                <span className={ui.rowTitle}>{a.title}</span>
                <span className={ui.rowSub}>{a.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
