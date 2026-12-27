import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { StreakCard } from '@/components/StreakCard'
import { pickTodaysQuestion, attemptedTodayIds } from '@/lib/today'
import { FIELDS } from '@/lib/fields'
import { useStore, fieldAccuracy, labExperienceCount } from '@/lib/store'
import { LABS, labById } from '@/labs'
import { latestAttemptMap, statusCounts } from '@/lib/quizFilter'
import { diagnoseMisconceptions, countTaggedWrongAttempts } from '@/lib/misconception'
import { accuracyView } from '@/lib/accuracy'
import { dueQuestions } from '@/lib/spacedRepetition'
import { todayJst } from '@/lib/dates'
import { questions } from '@/content/questions'
import { terms } from '@/content/terms'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './RecordsPage.module.css'

const WEEKS = 13

export default function RecordsPage() {
  usePageTitle('学習記録')
  const { store, streak, todayActive } = useStore()
  const todays = pickTodaysQuestion(attemptedTodayIds(store.attempts))

  /* 日ごとの学習量（演習の解答、用語の復習） */
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' })
    const add = (d: string, n = 1) => m.set(d, (m.get(d) ?? 0) + n)
    for (const a of store.attempts) add(fmt.format(new Date(a.at)))
    for (const r of Object.values(store.termReviews)) add(r.lastSeen)
    return m
  }, [store.attempts, store.termReviews])

  const days = useMemo(() => {
    const today = new Date(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date())}T12:00:00Z`)
    const out: { date: string; count: number }[] = []
    for (let i = WEEKS * 7 - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setUTCDate(d.getUTCDate() - i)
      const date = d.toISOString().slice(0, 10)
      out.push({ date, count: counts.get(date) ?? 0 })
    }
    return out
  }, [counts])

  const activeDays = days.filter((d) => d.count > 0).length

  const acc = fieldAccuracy(store)

  /* 最新が不正解の問題数（復習導線用） */
  const wrongCount = statusCounts(questions, latestAttemptMap(store.attempts)).wrong

  /* 今日の復習キュー（間隔反復で期限が来た問題）の件数 */
  const dueCount = dueQuestions(questions, store.reviews, todayJst()).length

  /* 誤答パターン診断（Issue #12）: choice 付き誤答のタグ集計 Top3 と、空状態の出し分け用件数 */
  const patterns = useMemo(() => diagnoseMisconceptions(store.attempts, questions), [store.attempts])
  const taggedWrong = useMemo(
    () => countTaggedWrongAttempts(store.attempts, questions),
    [store.attempts],
  )

  /* 実験の体験状況（Issue #16）。未体験の実験への導線に使う */
  const labDoneCount = labExperienceCount(store)
  const nextLab = LABS.find((l) => !(l.id in store.labExperiences))

  const unsureTerms = Object.entries(store.termReviews)
    .filter(([, r]) => r.confidence === 'unsure')
    .map(([id, r]) => ({ term: terms.find((t) => t.id === id), lastSeen: r.lastSeen }))
    .filter((x): x is { term: (typeof terms)[number]; lastSeen: string } => x.term != null)
    .sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1))

  return (
    <>
      <TopAppBar title="学習記録" />
      <div className={`${ui.page} ${s.page}`}>
        <StreakCard streak={streak} todayActive={todayActive} ctaTo={`/quiz/${todays.id}`} ctaLabel="今日の1問へ" />

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="rec-heatmap">
          <h2 className={ui.sectionTitle} id="rec-heatmap">
            学習カレンダー（過去{WEEKS}週間）
          </h2>
          <Heatmap days={days} activeDays={activeDays} />
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="rec-labs">
          <h2 className={ui.sectionTitle} id="rec-labs">
            実験の体験
          </h2>
          <p className={ui.lead}>
            実験ページで初めて操作すると「体験済み」になります。体験済み {labDoneCount} / 全 {LABS.length} 本。
          </p>
          <div className={ui.stack}>
            {nextLab && (
              <Link to={`/labs/${nextLab.id}`} className={ui.primaryBtn}>
                まだ体験していない実験へ（{nextLab.title}）
              </Link>
            )}
            <Link to="/labs" className={ui.primaryBtn}>
              実験一覧を見る
            </Link>
          </div>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="rec-accuracy">
          <h2 className={ui.sectionTitle} id="rec-accuracy">
            分野別 正答率
          </h2>
          <div className={ui.stack}>
            {FIELDS.map((f) => {
              /* 表示%・バー幅・aria-label は accuracyView の単一結果から生成する（Issue #15） */
              const view = accuracyView(f.name, acc[f.id])
              return (
                <div key={f.id} className={s.barRow}>
                  <span className={s.barLabel}>{f.name}</span>
                  <span className={s.track} role="img" aria-label={view.ariaLabel}>
                    <span className={s.fill} style={{ width: `${view.widthPct}%`, background: f.colorVar }} />
                  </span>
                  <span className={s.barValue}>{view.valueText}</span>
                </div>
              )
            })}
          </div>
          {Object.values(acc).every((a) => a.total === 0) && (
            <p className={ui.lead}>まだ記録がありません。演習を解くとここに表示されます。</p>
          )}
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="rec-review">
          <h2 className={ui.sectionTitle} id="rec-review">
            復習
          </h2>
          <div className={ui.stack}>
            <Link to="/quiz?status=due" className={ui.primaryBtn}>
              今日の復習を解く（{dueCount}問）
            </Link>
            <Link to="/quiz?status=wrong" className={ui.primaryBtn}>
              間違えた問題を復習する（{wrongCount}問）
            </Link>
          </div>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="rec-misconceptions">
          <h2 className={ui.sectionTitle} id="rec-misconceptions">
            誤答パターン
          </h2>
          {patterns.length === 0 ? (
            <p className={ui.lead}>
              {taggedWrong === 0
                ? 'タグ付きの誤答がまだありません。問題を解いていくと、よくある間違いの傾向がここに表示されます。'
                : `タグ付きの誤答はまだ${taggedWrong}件あり、同じ誤解がまだ2回以上くり返されていないため、パターンはまだ表示されません。`}
            </p>
          ) : (
            <>
              <p className={ui.lead}>
                同じ誤解を2回以上くり返しているパターンです。関連する実験で確認しましょう。
              </p>
              <div className={ui.stack}>
                {patterns.map((p) => (
                  <div key={p.tagId} className={s.pattern}>
                    <div className={s.patternHead}>
                      <span className={s.patternLabel}>{p.label}でつまずいている</span>
                      <span className={s.patternCount}>{p.count}回</span>
                    </div>
                    {p.labIds.length > 0 && (
                      <div className={s.patternLabs}>
                        関連実験:{' '}
                        {p.labIds.map((id, i) => (
                          <span key={id}>
                            {i > 0 && '・'}
                            <Link to={`/labs/${id}`} className={s.patternLabLink}>
                              {labById(id)?.title ?? id}
                            </Link>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="rec-unsure">
          <h2 className={ui.sectionTitle} id="rec-unsure">
            苦手用語
          </h2>
          {unsureTerms.length === 0 ? (
            <p className={ui.lead}>「あいまい」と記録した用語はまだありません。</p>
          ) : (
            <div className={ui.chipRow}>
              {unsureTerms.map(({ term }) => (
                <Link key={term.id} to={`/terms/${term.id}`} className={`${ui.chip} ${s.unsureChip}`}>
                  ? {term.name}
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

/* ---------- ヒートマップ ---------- */

function levelClass(count: number): string {
  if (count <= 0) return s.h0
  if (count <= 2) return s.h1
  if (count <= 4) return s.h2
  return s.h3
}

function Heatmap({ days, activeDays }: { days: { date: string; count: number }[]; activeDays: number }) {
  const cell = 12
  const gap = 2
  const pitch = cell + gap
  const cols = WEEKS
  const rows = 7
  const svgW = cols * pitch + 4
  const svgH = rows * pitch + 4
  return (
    <div className={s.heatmapWrap}>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className={s.heatmap}
        role="img"
        aria-label={`過去${WEEKS}週間の学習カレンダー。${activeDays}日学習しました。`}
      >
        <title>学習カレンダー</title>
        {days.map((d, i) => {
          const col = Math.floor(i / rows)
          const row = i % rows
          return (
            <rect
              key={d.date}
              x={2 + col * pitch}
              y={2 + row * pitch}
              width={cell}
              height={cell}
              rx={3}
              className={levelClass(d.count)}
            >
              <title>{`${d.date}: ${d.count > 0 ? `${d.count}件の学習` : '学習なし'}`}</title>
            </rect>
          )
        })}
      </svg>
      <div className={s.legend} aria-hidden="true">
        <span className={s.legendItem}>
          <span className={`${s.sw} ${s.h0}`} /> 0回
        </span>
        <span className={s.legendItem}>
          <span className={`${s.sw} ${s.h1}`} /> 1〜2回
        </span>
        <span className={s.legendItem}>
          <span className={`${s.sw} ${s.h2}`} /> 3〜4回
        </span>
        <span className={s.legendItem}>
          <span className={`${s.sw} ${s.h3}`} /> 5回以上
        </span>
      </div>
    </div>
  )
}
