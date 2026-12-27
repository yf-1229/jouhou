import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { FieldCard } from '@/components/FieldCard'
import { FIELDS } from '@/lib/fields'
import { THEMES } from '@/lib/themes'
import { useStore, fieldProgress } from '@/lib/store'
import { questions, questionsByField } from '@/content/questions'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './HomePage.module.css'

export default function FieldsPage() {
  usePageTitle('分野')
  const { store } = useStore()
  return (
    <>
      <TopAppBar title="分野" />
      <div className={`${ui.page} ${s.page}`}>
        <p className={ui.lead}>
          情報Ⅰの4分野。実験で仕組みを動かして確かめ、問題の解説と用語で定着させましょう。
        </p>
        <div className={`${ui.stack} ${s.grid}`}>
          {FIELDS.map((f) => (
            <FieldCard
              key={f.id}
              fieldId={f.id}
              ratio={fieldProgress(store, questionsByField(f.id).map((q) => q.id))}
            />
          ))}
        </div>
        <p className={ui.lead}>全{questions.length}問。分野を選ぶと、用語とミニ問題の一覧へ進めます。</p>

        <section aria-labelledby="theme-section">
          <h2 className={ui.sectionTitle} id="theme-section">
            テーマで探す
          </h2>
          <p className={ui.lead}>
            4つの分野は学習記録のための分類です。デジタル表現（標本化・量子化・圧縮・ビットと2進数など）のように
            分野をまたいで並べて見たい切り口は、テーマとして横断して探せます。
          </p>
          <div className={ui.chipRow}>
            {THEMES.map((t) => (
              <Link key={t.id} to={`/labs?theme=${t.id}`} className={ui.chip} title={t.short}>
                {t.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
