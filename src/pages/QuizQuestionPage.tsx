import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { CheckIcon, CrossIcon, CircleIcon, StarIcon, FlagIcon } from '@/components/Icons'
import { ReportDialog } from '@/components/ReportDialog'
import { CodeText, InlineCode } from '@/components/CodeText'
import { FIELDS } from '@/lib/fields'
import { useReducedMotion } from '@/lib/motion'
import { nextQuestionId } from '@/lib/nextQuestion'
import {
  filterQuestions,
  hasQuizContext,
  latestAttemptMap,
  nextInFieldDiffQueue,
  nextInStatusQueue,
  parseQuizFilter,
  questionPath,
  quizContextLabel,
  quizListPath,
  sortForList,
  STATUS_DONE_MESSAGE,
  STATUS_QUEUE_LABEL,
} from '@/lib/quizFilter'
import { dueQuestionIds } from '@/lib/spacedRepetition'
import { todayJst } from '@/lib/dates'
import { useStore } from '@/lib/store'
import { questionById, questions } from '@/content/questions'
import { misconceptionTagById } from '@/content/misconceptionTags'
import { labById } from '@/labs'
import { usePageTitle } from '@/lib/usePageTitle'
import NotFoundPage from './NotFoundPage'
import ui from '@/styles/ui.module.css'
import s from './QuizQuestionPage.module.css'

/** 問題ごとのインタラクティブ図解（解説を開いたときにだけ読み込む） */
const QuestionFigure = lazy(() => import('@/figures'))

/** reduced motion 環境では即時スクロールにする */
function scrollToRef(el: HTMLElement | null) {
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

export default function QuizQuestionPage() {
  const { id } = useParams()
  /* 問題IDを key にして本体を再マウントする。
     「すぐに次の問題を解く」は同じルートのままパラメータだけ変わるため、
     key がないと前の問題の選択・判定状態が次問の描画に混ざる（Issue #5）。 */
  return <QuizQuestionContent key={id ?? ''} />
}

function QuizQuestionContent() {
  const { id } = useParams()
  const [params] = useSearchParams()
  /* 絞り込み文脈（一覧から引き継いだクエリ）。共有パーサでホワイトリスト検証し、不正値は 'all' 扱い（Issue #17） */
  const filter = parseQuizFilter(params)
  const context = hasQuizContext(filter)
  const listPath = quizListPath(filter)
  const contextLabel = quizContextLabel(filter)
  const q = id ? questionById(id) : undefined
  /* 不明なIDでは NotFoundPage を返す。子の usePageTitle より親のエフェクトが後に実行されるため、
     ここで同じタイトルを指定しておく */
  usePageTitle(q ? '問題' : 'ページが見つかりません')

  const { store, later, toggleLater, recordAttempt } = useStore()
  const [selected, setSelected] = useState<number | null>(null)
  const [result, setResult] = useState<boolean | null>(null)
  const [showExp, setShowExp] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const expRef = useRef<HTMLElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const expBtnRef = useRef<HTMLButtonElement>(null)
  const reduceMotion = useReducedMotion()

  /* 問題が切り替わると本体が再マウントされる（選択・結果・解説・報告フォームは初期状態）ので、
     ページ先頭へ戻すだけにする */
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  /* 回答後はフィードバックへフォーカスを移し、読み上げとキーボード操作の起点にする */
  useEffect(() => {
    if (result != null) feedbackRef.current?.focus({ preventScroll: true })
  }, [result])

  /* 絞り込み文脈があるときの次問題キュー（Issue #17）。
     一覧の表示順（sortForList）と同じ順序で、status 絞り込みなら回答前の順序を優先して次を決める */
  const latest = latestAttemptMap(store.attempts)
  const dueIds = dueQuestionIds(store.reviews, todayJst())
  const queueAfter = sortForList(filterQuestions(questions, filter, latest, dueIds), later).map((x) => x.id)
  /* 回答前のキュー順序を初回レンダリング時に保持する（回答で store が変わっても
     「回答前のキューで現在の次にいた問題」を優先するため） */
  const queueBeforeRef = useRef<readonly string[] | null>(null)
  if (queueBeforeRef.current === null) queueBeforeRef.current = queueAfter
  const queueNext = useMemo(() => {
    if (!context || !q) return null
    if (filter.status !== 'all') return nextInStatusQueue(queueBeforeRef.current ?? [], q.id, new Set(queueAfter))
    return nextInFieldDiffQueue(queueAfter, q.id)
  }, [context, q, filter, queueAfter])

  if (!q) return <NotFoundPage />

  const field = FIELDS.find((f) => f.id === q.fieldId)!
  const isLater = later.includes(q.id)
  const answered = result != null
  const expId = `exp-${q.id}`

  /* 不正解で選んだ選択肢に誤答タグがあれば、解説内に「ありがちな誤解」の1行を出す（Issue #12） */
  const wrongTagId = !result && selected != null ? (q.choiceTags?.[selected] ?? null) : null
  const wrongTag = wrongTagId ? misconceptionTagById(wrongTagId) : undefined

  /* 前回の結果（Storeに記録されている最新の解答）を表示用に取得 */
  const prevAttempt = [...store.attempts].reverse().find((a) => a.questionId === q.id)
  const introText = prevAttempt
    ? prevAttempt.correct
      ? '前回は正解しました。仕上げにもう一度確認しましょう。'
      : '前回は不正解でした。解説と図解で確認しましょう。'
    : null

  const answer = () => {
    if (selected == null || answered) return
    const correct = selected === q.answerIndex
    /* 選んだ選択肢も記録する（Issue #12 誤答パターン診断。旧記録は choice 無しのまま） */
    recordAttempt(q.fieldId, q.id, correct, selected)
    setResult(correct)
    setShowExp(false)
  }
  const showExplanation = () => {
    setShowExp(true)
    /* パネルの展開（220ms）と図解の読み込み後に位置を合わせる */
    window.setTimeout(() => scrollToRef(expRef.current), reduceMotion ? 0 : 240)
  }
  const hideExplanation = () => {
    setShowExp(false)
    requestAnimationFrame(() => expBtnRef.current?.focus({ preventScroll: true }))
  }

  /* 次の問題（Issue #17）。文脈が無ければ従来どおり登録順（最後の次は先頭に戻る）、
     文脈があれば同じ絞り込みキュー内の次へ進む（status 絞り込みなら残り件数つき・完了判定つき） */
  const nextId = context ? queueNext?.nextId : nextQuestionId(q.id)
  const nextTo = nextId ? questionPath(nextId, filter) : listPath
  const statusQueue = context && filter.status !== 'all' ? filter.status : null
  const nextLabel = !context
    ? nextId
      ? 'すぐに次の問題を解く'
      : '問題一覧へ'
    : nextId
      ? statusQueue
        ? `次の問題へ（${STATUS_QUEUE_LABEL[statusQueue]}・残り${queueNext?.remaining ?? 0}問）`
        : '次の問題へ'
      : '絞り込み一覧へ戻る'
  const queueDone = statusQueue != null && queueNext?.done === true
  /* 回答後も現在の問題がキューに残っている（status=wrong で再び不正解など）。
     このとき「すべて解き終えました」とは言わず、まだ残っている旨と残り件数を出す（Issue #17） */
  const stillQueued = statusQueue != null && queueNext?.currentStillQueued === true

  return (
    <>
      <TopAppBar
        title="問題"
        /* 絞り込み文脈があれば同じ条件の一覧へ戻す（Issue #17）。無ければ従来どおり /quiz */
        backTo={listPath}
        right={
          <>
            <button
              type="button"
              className={`${ui.laterBtn} ${isLater ? ui.laterOn : ''}`}
              aria-pressed={isLater}
              aria-label={isLater ? '「後で解く」を解除' : 'あとで解く'}
              onClick={() => toggleLater(q.id)}
            >
              <StarIcon filled={isLater} />
            </button>
            <button
              type="button"
              className={ui.laterBtn}
              aria-label="この問題を報告"
              onClick={() => setReportOpen(true)}
            >
              <FlagIcon />
            </button>
          </>
        }
      />
      <div className={`${ui.page} ${s.page}`}>
        <div className={s.meta}>
          <span className={ui.chip} style={{ background: field.tintVar }}>
            {field.name}
          </span>
          <span className={ui.chip} aria-label={`難易度${q.difficulty}`}>
            {'★'.repeat(q.difficulty)}
          </span>
          {q.topic && <span className={ui.chip}>{q.topic}</span>}
          {contextLabel && <span className={ui.chip}>{contextLabel}</span>}
        </div>

        {/* 問題文: コードブロック・インラインコード記法を解釈して描画する（Issue #43） */}
        <CodeText text={q.text} className={s.text} />
        {introText && (
          <p className={ui.lead} aria-live="polite">
            {introText}
          </p>
        )}

        {/* 選択肢: 行全体がタップ可能（44px以上） */}
        <div role="radiogroup" aria-label="選択肢" className={ui.stack}>
          {q.choices.map((choice, i) => {
            const isSelected = selected === i
            const isAnswer = i === q.answerIndex
            const cls = [
              s.choice,
              !answered && isSelected ? s.choiceSelected : '',
              answered && isAnswer ? s.choiceCorrect : '',
              answered && isSelected && !isAnswer ? s.choiceWrong : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-disabled={answered}
                aria-label={
                  answered && isAnswer
                    ? `${choice}（正解）`
                    : answered && isSelected
                      ? `${choice}（不正解の解答）`
                      : undefined
                }
                className={cls}
                onClick={() => {
                  if (!answered) setSelected(i)
                }}
              >
                <span className={s.choiceMark} aria-hidden="true">
                  {answered && isAnswer ? (
                    <CheckIcon />
                  ) : answered && isSelected && !isAnswer ? (
                    <CrossIcon />
                  ) : (
                    <CircleIcon />
                  )}
                </span>
                <span className={s.choiceText}>
                  <InlineCode text={choice} />
                </span>
              </button>
            )
          })}
        </div>

        {/* 正誤フィードバック（色＋アイコン＋テキスト） */}
        {answered && (
          <div
            ref={feedbackRef}
            className={`${s.feedback} ${result ? s.feedbackOk : s.feedbackNg}`}
            role="status"
            tabIndex={-1}
          >
            <span className={s.feedbackIcon} aria-hidden="true">
              {result ? <CheckIcon size={22} /> : <CrossIcon size={22} />}
            </span>
            <span className={s.feedbackText}>{result ? '正解！' : '不正解'}</span>
          </div>
        )}

        {/* 解説（「解説を見る」で開く）: 問題ごとのインタラクティブ図解つき */}
        {answered && (
          <section
            ref={expRef}
            id={expId}
            className={`${ui.card} ${s.exp} ${showExp ? s.expOpen : ''}`}
            aria-label="解説"
            aria-hidden={!showExp}
          >
            <div className={s.expInner}>
              <h2 className={ui.sectionTitle}>解説</h2>
              {/* 解説: 空行で段落分割しつつ、コードブロック・インラインコード記法を解釈する（Issue #43） */}
              <CodeText text={q.explanation} paragraphs paraClassName={s.expPara} />
              {wrongTag && (
                <p className={s.misconception}>
                  ありがちな誤解: {wrongTag.label}
                  {wrongTag.labIds.length > 0 && (
                    <span className={s.misconceptionLabs}>
                      （関連実験:{' '}
                      {wrongTag.labIds.map((id, i) => (
                        <span key={id}>
                          {i > 0 && '・'}
                          <Link to={`/labs/${id}`}>{labById(id)?.title ?? id}</Link>
                        </span>
                      ))}
                      ）
                    </span>
                  )}
                </p>
              )}
              {showExp && (
                <div className={s.figure}>
                  <Suspense
                    fallback={
                      <div className={s.figSkeleton} role="status">
                        図解を準備中…
                      </div>
                    }
                  >
                    <QuestionFigure id={q.id} />
                  </Suspense>
                </div>
              )}
              {q.source && (
                <p className={s.source}>参考: {q.source}（問題文・図表は本サイトの独自作成）</p>
              )}
            </div>
          </section>
        )}

        {/* 下部固定ボタン: 回答後はまず解説へ促す（Issue #36: 「解説を見る」を「次の問題へ」より上に置き、
            塗りの primary ボタンを解説側に渡して視覚的優先度も解説側を同等以上にする。
            「次の問題へ」は文脈があれば絞り込みキュー内の次へ（Issue #17）。
            DOM順 = 見た目の順序 = フォーカス順序。 */}
        <div className={ui.bottomBar}>
          {!answered ? (
            <button
              type="button"
              className={`${ui.primaryBtn} ${ui.fullWidth}`}
              onClick={answer}
              disabled={selected == null}
            >
              解答する
            </button>
          ) : (
            <div className={s.barCol}>
              {queueDone && statusQueue && (
                <p className={ui.lead} role="status">
                  {STATUS_DONE_MESSAGE[statusQueue]}
                </p>
              )}
              {stillQueued && statusQueue && (
                <p className={ui.lead} role="status">
                  {STATUS_QUEUE_LABEL[statusQueue]}がまだ残っています（この問題を含む残り
                  {queueNext?.remaining ?? 0}問）
                </p>
              )}
              <button
                ref={expBtnRef}
                type="button"
                className={`${ui.primaryBtn} ${ui.fullWidth}`}
                aria-expanded={showExp}
                aria-controls={expId}
                onClick={showExp ? hideExplanation : showExplanation}
              >
                {showExp ? '解説を隠す' : '解説を見る'}
              </button>
              <Link to={nextTo} className={`${ui.subtleBtn} ${ui.fullWidth}`}>
                {nextLabel}
              </Link>
              {queueDone && (
                <>
                  <Link to="/" className={`${ui.subtleBtn} ${ui.fullWidth}`}>
                    ホームへ
                  </Link>
                  <Link to="/records" className={`${ui.subtleBtn} ${ui.fullWidth}`}>
                    学習記録を見る
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
        <ReportDialog questionId={q.id} open={reportOpen} onClose={() => setReportOpen(false)} />
      </div>
    </>
  )
}
