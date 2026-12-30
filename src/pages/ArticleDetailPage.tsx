import { Link, useParams } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { articles } from '@/content/articles'
import { LABS } from '@/labs'
import { questions } from '@/content/questions'
import { terms } from '@/content/terms'
import { usePageTitle } from '@/lib/usePageTitle'
import NotFoundPage from './NotFoundPage'
import ui from '@/styles/ui.module.css'
import s from './ArticleDetailPage.module.css'

export default function ArticleDetailPage() {
  const { slug } = useParams()
  const article = slug ? articles.find((a) => a.slug === slug) : undefined
  /* 不明なslugでは NotFoundPage を返す（親のエフェクトが後に実行されるためタイトルを揃える） */
  usePageTitle(article?.title ?? 'ページが見つかりません')

  if (!article) return <NotFoundPage />

  const relatedLabs = article.relatedLabIds
    .map((id) => LABS.find((l) => l.id === id))
    .filter((l): l is NonNullable<typeof l> => l != null)
  const relatedQuestions = article.relatedQuestionIds
    .map((id) => questions.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => q != null)
  const relatedTerms = article.relatedTermIds
    .map((id) => terms.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => t != null)

  return (
    <>
      <TopAppBar title={article.title} backTo="/articles" />
      <div className={`${ui.page} ${s.page}`}>
        <article className={s.article}>
          <header className={s.header}>
            <p className={s.date}>{article.publishedAt}</p>
            <p className={ui.lead}>{article.description}</p>
          </header>

          {article.sections.map((section) => (
            <section key={section.heading} className={s.section} aria-label={section.heading}>
              <h2 className={ui.sectionTitle}>{section.heading}</h2>
              {section.paragraphs.map((para, i) => (
                <p key={i} className={s.body}>
                  {para}
                </p>
              ))}
              {section.links && section.links.length > 0 && (
                <ul className={s.linkList}>
                  {section.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to} className={s.link}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section aria-labelledby="article-related">
            <h2 className={ui.sectionTitle} id="article-related">
              関連コンテンツ
            </h2>
            <div className={ui.stack}>
              {relatedLabs.map((l) => (
                <Link key={l.id} to={`/labs/${l.id}`} className={ui.rowLink}>
                  <span className={ui.rowMain}>
                    <span className={s.meta}>
                      <span className={ui.chip}>実験</span>
                    </span>
                    <span className={ui.rowTitle}>{l.title}</span>
                    <span className={ui.rowSub}>{l.summary}</span>
                  </span>
                </Link>
              ))}
              {relatedQuestions.map((q) => (
                <Link key={q.id} to={`/quiz/${q.id}`} className={ui.rowLink}>
                  <span className={ui.rowMain}>
                    <span className={s.meta}>
                      <span className={ui.chip}>演習</span>
                    </span>
                    <span className={ui.rowTitle}>{q.id}</span>
                    <span className={ui.rowSub}>{q.text.split('\n')[0]}</span>
                  </span>
                </Link>
              ))}
              {relatedTerms.map((t) => (
                <Link key={t.id} to={`/terms/${t.id}`} className={ui.rowLink}>
                  <span className={ui.rowMain}>
                    <span className={s.meta}>
                      <span className={ui.chip}>用語</span>
                    </span>
                    <span className={ui.rowTitle}>{t.name}</span>
                    <span className={ui.rowSub}>{t.short}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <p className={s.note}>
            本サイトは非公式の学習サイトです。大学入試センターとは関係ありません。
          </p>
        </article>
      </div>
    </>
  )
}
