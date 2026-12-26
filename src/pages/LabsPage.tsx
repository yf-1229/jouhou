import { Link, useSearchParams } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { Segmented } from '@/components/Segmented'
import { LabCard } from '@/components/LabCard'
import { FIELDS } from '@/lib/fields'
import { THEMES } from '@/lib/themes'
import { LABS, labsByField, pickTodaysLab } from '@/labs'
import { useStore } from '@/lib/store'
import {
  filterLabs,
  hasLabFilter,
  LAB_QUERY_MAX,
  parseLabFilter,
  type LabStatusFilter,
} from '@/lib/labFilter'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './LabsPage.module.css'

type FieldFilter = 'all' | (typeof FIELDS)[number]['id']
type ThemeFilter = 'all' | (typeof THEMES)[number]['id']

const FIELD_OPTIONS: readonly { value: FieldFilter; label: string }[] = [
  { value: 'all', label: 'すべて' },
  ...FIELDS.map((f) => ({ value: f.id as FieldFilter, label: f.name })),
]

const THEME_OPTIONS: readonly { value: ThemeFilter; label: string }[] = [
  { value: 'all', label: 'すべて' },
  ...THEMES.map((t) => ({ value: t.id as ThemeFilter, label: t.name })),
]

const STATUS_OPTIONS: readonly { value: LabStatusFilter; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'done', label: '体験済み' },
  { value: 'undone', label: '未体験' },
]

export default function LabsPage() {
  usePageTitle('実験')
  const [params, setParams] = useSearchParams()
  const { store } = useStore()
  const todays = pickTodaysLab()

  /* URLクエリは labFilter.ts の共有パーサでホワイトリスト検証する（Issue #23。不正値は全件扱い） */
  const filter = parseLabFilter(params)
  const filtering = hasLabFilter(filter)

  const setFilter = (key: 'q' | 'field' | 'theme' | 'status', value: string) => {
    const next = new URLSearchParams(params)
    if (value === '' || value === 'all') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const doneIds = new Set(Object.keys(store.labExperiences))
  const filtered = filterLabs(LABS, filter, doneIds)

  const renderCard = (lab: (typeof LABS)[number]) => (
    <LabCard key={lab.id} lab={lab} today={lab.id === todays.id} done={doneIds.has(lab.id)} />
  )

  return (
    <>
      <TopAppBar title="実験" />
      <div className={`${ui.page} ${s.page}`}>
        <p className={ui.lead}>
          スライダーやボタンを動かして、結果が変わるのを確かめる。問題を解く前に仕組みを触っておくと、解説が読みやすくなります。
        </p>

        <div className={s.searchWrap}>
          <label className={ui.srOnly} htmlFor="lab-search">
            実験を検索
          </label>
          <input
            id="lab-search"
            type="search"
            className={s.search}
            placeholder="実験を検索（例: 圧縮 / ビット）"
            aria-label="実験を検索（タイトル・概要・テーマ名など）"
            value={filter.q}
            maxLength={LAB_QUERY_MAX}
            onChange={(e) => setFilter('q', e.target.value)}
          />
        </div>

        <div className={ui.stack}>
          <span className={ui.panelTitle} id="labs-field-filter">
            分野で絞り込む
          </span>
          <Segmented
            label="分野フィルタ"
            value={filter.field}
            options={FIELD_OPTIONS}
            onChange={(v) => setFilter('field', v)}
          />
        </div>

        <div className={ui.stack}>
          <span className={ui.panelTitle} id="labs-theme-filter">
            テーマで絞り込む
          </span>
          <Segmented
            label="テーマフィルタ"
            value={filter.theme}
            options={THEME_OPTIONS}
            onChange={(v) => setFilter('theme', v)}
          />
        </div>

        <div className={ui.stack}>
          <span className={ui.panelTitle} id="labs-status-filter">
            体験の記録で絞り込む
          </span>
          <Segmented
            label="体験記録フィルタ"
            value={filter.status}
            options={STATUS_OPTIONS}
            onChange={(v) => setFilter('status', v)}
          />
        </div>

        <p className={ui.lead} aria-live="polite">
          {filtering ? `${filtered.length}件見つかりました（全${LABS.length}本）` : `全${LABS.length}本`}
        </p>

        {filtering ? (
          filtered.length === 0 ? (
            <div className={`${ui.empty} ${s.emptyBox}`} role="status">
              <p>条件に合う実験が見つかりませんでした。</p>
              <p>
                <Link to="/labs" className={ui.subtleBtn}>
                  絞り込みをクリア
                </Link>
              </p>
            </div>
          ) : (
            <section aria-label="絞り込み結果">
              <div className={ui.labGrid}>{filtered.map(renderCard)}</div>
            </section>
          )
        ) : (
          FIELDS.map((field) => {
            const labs = labsByField(field.id)
            if (labs.length === 0) return null
            return (
              <section key={field.id} aria-labelledby={`labs-${field.id}`}>
                <h2 className={ui.sectionTitle} id={`labs-${field.id}`}>
                  {field.name}
                </h2>
                <div className={ui.labGrid}>{labs.map(renderCard)}</div>
              </section>
            )
          })
        )}

        {!filtering && <p className={ui.lead}>全{LABS.length}本。4分野から、気になる実験を選んでください。</p>}
      </div>
    </>
  )
}
