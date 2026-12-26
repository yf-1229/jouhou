import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { StreakCard } from '@/components/StreakCard'
import { FieldCard } from '@/components/FieldCard'
import { LabCard } from '@/components/LabCard'
import { GearIcon } from '@/components/Icons'
import { FIELDS } from '@/lib/fields'
import { LABS, labsByField, pickTodaysLab } from '@/labs'
import { useStore, fieldProgress, labExperienceCount } from '@/lib/store'
import { pickTodaysQuestion, attemptedTodayIds } from '@/lib/today'
import { dueQuestions } from '@/lib/spacedRepetition'
import { todayJst } from '@/lib/dates'
import { questions, questionsByField } from '@/content/questions'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './HomePage.module.css'

export default function HomePage() {
  usePageTitle()
  const { store, streak, todayActive } = useStore()
  const todays = pickTodaysQuestion(attemptedTodayIds(store.attempts))
  const todaysLab = pickTodaysLab()
  /* 今日の復習（間隔反復で期限が来た問題）の件数 */
  const dueCount = dueQuestions(questions, store.reviews, todayJst()).length
  const homeLabs = [
    todaysLab,
    ...FIELDS.filter((field) => field.id !== todaysLab.fieldId)
      .map((field) => labsByField(field.id)[0])
      .filter((lab) => lab != null),
  ]

  return (
    <>
      <TopAppBar
        title="jouhou"
        right={
          <Link to="/settings" className={s.gear} aria-label="設定">
            <GearIcon />
          </Link>
        }
      />
      <div className={`${ui.page} ${s.page}`}>
        <section aria-labelledby="home-labs">
          <div className={ui.titleRow}>
            <h2 className={ui.sectionTitle} id="home-labs">
              動かして学ぶ
            </h2>
            <Link to="/labs" className={s.more}>
              すべて見る →
            </Link>
          </div>
          <p className={`${ui.lead} ${s.lead}`}>
            スライダーやボタンを動かすと、結果がその場で変わります。まず仕組みを触ってから、問題で確かめましょう。全{LABS.length}本の実験があります（体験済み{' '}
            {labExperienceCount(store)} / 全 {LABS.length} 本）。
          </p>
          <div className={ui.labGrid}>
            {homeLabs.map((lab) => (
              <LabCard key={lab.id} lab={lab} today={lab.id === todaysLab.id} done={lab.id in store.labExperiences} />
            ))}
          </div>
        </section>

        <StreakCard streak={streak} todayActive={todayActive} ctaTo={`/quiz/${todays.id}`} />

        <section aria-labelledby="home-review">
          <h2 className={ui.sectionTitle} id="home-review">
            今日の復習
          </h2>
          {dueCount > 0 ? (
            <div className={s.todayCard}>
              <Link to="/quiz?status=due" className={s.todayLink}>
                <span className={s.todayText}>今日の復習 {dueCount}問</span>
                <span className={s.todayCta} aria-hidden="true">
                  復習する →
                </span>
              </Link>
            </div>
          ) : (
            <p className={ui.lead}>今日の復習はありません。問題を解くと間隔を空けて再出題されます。</p>
          )}
        </section>

        <section aria-labelledby="home-today">
          <h2 className={ui.sectionTitle} id="home-today">
            今日の1問
          </h2>
          <div className={s.todayCard}>
            <Link to={`/quiz/${todays.id}`} className={s.todayLink}>
              <span className={ui.chip} style={{ background: FIELDS.find((f) => f.id === todays.fieldId)!.tintVar }}>
                {FIELDS.find((f) => f.id === todays.fieldId)!.name}
              </span>
              <span className={s.todayText}>{todays.text.split('\n')[0]}</span>
              <span className={s.todayCta} aria-hidden="true">
                解く →
              </span>
            </Link>
          </div>
        </section>

        <section aria-labelledby="home-fields">
          <div className={ui.titleRow}>
            <h2 className={ui.sectionTitle} id="home-fields">
              分野から学ぶ
            </h2>
            <Link to="/fields" className={s.more}>
              すべて見る →
            </Link>
          </div>
          <div className={`${ui.stack} ${s.grid}`}>
            {FIELDS.map((f) => (
              <FieldCard
                key={f.id}
                fieldId={f.id}
                ratio={fieldProgress(store, questionsByField(f.id).map((q) => q.id))}
              />
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
