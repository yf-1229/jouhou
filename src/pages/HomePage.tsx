import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { StreakCard } from '@/components/StreakCard'
import { FieldCard } from '@/components/FieldCard'
import { LabCard } from '@/components/LabCard'
import { AdSlot } from '@/components/AdSlot'
import { GearIcon } from '@/components/Icons'
import { FIELDS } from '@/lib/fields'
import { LABS, labsByField, pickTodaysLab } from '@/labs'
import { useStore, fieldProgress, labExperienceCount } from '@/lib/store'
import { pickTodaysQuestion, attemptedTodayIds } from '@/lib/today'
import { dueQuestions } from '@/lib/spacedRepetition'
import { latestAttemptMap, statusCounts } from '@/lib/quizFilter'
import { formatTargetPlan, targetDatePlan } from '@/lib/targetDate'
import { todayJst } from '@/lib/dates'
import {
  homeSectionOrder,
  isReturningLearner,
  selectHomeLabs,
  type HomeSectionId,
} from '@/lib/homeToday'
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
  /* 継続学習者なら「今日やること」を最上部に出す（Issue #18） */
  const hasRecord = isReturningLearner(store, dueCount)
  /* 実験カードの顔ぶれ。今日の実験は先頭のまま、他分野は未体験を優先（Issue #18） */
  const homeLabs = selectHomeLabs(
    todaysLab,
    FIELDS.filter((field) => field.id !== todaysLab.fieldId).map((field) => labsByField(field.id)),
    new Set(Object.keys(store.labExperiences)),
  )
  const todaysField = FIELDS.find((f) => f.id === todays.fieldId)!
  /* 目標日（試験日）からの逆算。未設定・不正な日付なら null で、従来表示のまま何も出さない（Issue #28） */
  const targetPlan = targetDatePlan({
    targetDate: store.targetDate,
    today: todayJst(),
    unanswered: statusCounts(questions, latestAttemptMap(store.attempts)).unanswered,
  })

  /* 「今日やること」ブロック。今日の1問への導線はこの中の1枚だけにする */
  const todaySection = (
    <section aria-labelledby="home-today">
      <h2 className={ui.sectionTitle} id="home-today">
        今日やること
      </h2>
      <div className={ui.stack}>
        {targetPlan != null && (
          <div className={s.todayCard}>
            <p className={s.targetPlan}>{formatTargetPlan(targetPlan)}</p>
          </div>
        )}
        {/* ホームでは ctaTo を渡さず、連続学習カードの CTA との重複導線を消す */}
        <StreakCard streak={streak} todayActive={todayActive} />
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
          /* 復習0件の日は見出しを立てず、1行の控えめな表示に弱める */
          <p className={s.todayEmpty}>今日の復習はありません。問題を解くと間隔を空けて再出題されます。</p>
        )}
        <div className={s.todayCard}>
          <Link to={`/quiz/${todays.id}`} className={s.todayLink}>
            <span className={ui.chip} style={{ background: todaysField.tintVar }}>
              {todaysField.name}
            </span>
            <span className={s.todayText}>{todays.text.split('\n')[0]}</span>
            <span className={s.todayCta} aria-hidden="true">
              解く →
            </span>
          </Link>
        </div>
      </div>
    </section>
  )

  const labsSection = (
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
  )

  const fieldsSection = (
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
  )

  const sections: Record<HomeSectionId, ReactNode> = {
    today: todaySection,
    labs: labsSection,
    fields: fieldsSection,
  }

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
        {homeSectionOrder(hasRecord).map((id, index) => (
          <Fragment key={id}>
            {sections[id]}
            {/* 広告枠1: 先頭セクションの直後（ホーム上部付近。学習操作の直前には置かない） */}
            {index === 0 && <AdSlot slotKey="home-1" />}
          </Fragment>
        ))}
        {/* 広告枠2: ページ最下部 */}
        <AdSlot slotKey="home-2" />
      </div>
    </>
  )
}
