/**
 * 実験一覧の検索・絞り込みロジック（Issue #23）
 * - キーワード検索はタイトル・概要・takeaway・テーマ名・分野名への部分一致
 * - 空白（半角/全角）区切りの AND 条件。空なら条件なし
 * - 分野・テーマ・体験済み/未体験フィルタ。記録の読み取りは labExperiences 由来の
 *   ID集合（doneIds）を使う。localStorage の形式は変えない
 * - URLクエリ（?q= & ?field= & ?theme= & ?status=done|undone）の解析・直列化も
 *   ここで純粋関数として扱う（ホワイトリスト検証つき。不正値は全件扱いに無視）
 */
import type { Lab } from '@/labs'
import { getField, isFieldId, type FieldId } from './fields'
import { getTheme, isThemeId, type ThemeId } from './themes'

export type LabStatusFilter = 'all' | 'done' | 'undone'

export type LabFilter = {
  /** キーワード（未入力は ''） */
  q: string
  field: 'all' | FieldId
  theme: 'all' | ThemeId
  status: LabStatusFilter
}

export const DEFAULT_LAB_FILTER: LabFilter = { q: '', field: 'all', theme: 'all', status: 'all' }

const STATUS_VALUES: readonly LabStatusFilter[] = ['all', 'done', 'undone']

/** 検索語の長さ上限（超過分は切り捨てる） */
export const LAB_QUERY_MAX = 100

/**
 * URLのクエリ（URLSearchParams または生のクエリ文字列）からフィルタを組み立てる。
 * field / theme / status はホワイトリストで検証し、不正な値は 'all'（全件）として無視する。
 * q は任意の文字列を受け取るが、長さは LAB_QUERY_MAX（100文字）に切り詰める
 * （URLエンコード済みの値として扱う。任意URLは受け付けない）
 */
export function parseLabFilter(params: URLSearchParams | string): LabFilter {
  const p = typeof params === 'string' ? new URLSearchParams(params) : params
  const rawField = p.get('field') ?? 'all'
  const rawTheme = p.get('theme') ?? 'all'
  const rawStatus = p.get('status') ?? 'all'
  return {
    q: (p.get('q') ?? '').slice(0, LAB_QUERY_MAX),
    field: isFieldId(rawField) ? rawField : 'all',
    theme: isThemeId(rawTheme) ? rawTheme : 'all',
    status: (STATUS_VALUES as readonly string[]).includes(rawStatus) ? (rawStatus as LabStatusFilter) : 'all',
  }
}

/**
 * フィルタをクエリ文字列に直列化する。デフォルト値（'' / 'all'）は省略する
 * （例: '?theme=digital'、'?q=圧縮&status=undone'）。条件が無いときは空文字列を返す
 */
export function serializeLabFilter(filter: LabFilter): string {
  const p = new URLSearchParams()
  const q = filter.q.trim()
  if (q !== '') p.set('q', q)
  if (filter.field !== 'all') p.set('field', filter.field)
  if (filter.theme !== 'all') p.set('theme', filter.theme)
  if (filter.status !== 'all') p.set('status', filter.status)
  const serialized = p.toString()
  return serialized ? `?${serialized}` : ''
}

/** 何らかの絞り込み条件があるか */
export function hasLabFilter(filter: LabFilter): boolean {
  return (
    filter.q.trim() !== '' ||
    filter.field !== 'all' ||
    filter.theme !== 'all' ||
    filter.status !== 'all'
  )
}

/** 絞り込み条件つきの実験一覧パス（例: '/labs?theme=digital'。条件なしなら '/labs'） */
export function labsPath(filter: LabFilter): string {
  return `/labs${serializeLabFilter(filter)}`
}

/** 検索語を空白（半角スペース・全角スペース・タブ等）区切りの AND 条件に分割して正規化する */
export function queryTerms(q: string): string[] {
  return q
    .split(/[\s　]+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t !== '')
}

/**
 * 1本の実験が検索条件に合うか。
 * タイトル・概要・takeaway・テーマ名・分野名を対象に、全ての語が部分一致すれば true
 */
export function labMatchesQuery(lab: Lab, terms: readonly string[]): boolean {
  if (terms.length === 0) return true
  const field = getField(lab.fieldId)
  const theme = getTheme(lab.themeId)
  const haystack = [lab.title, lab.summary, lab.takeaway, theme?.name ?? '', field?.name ?? '']
    .join('\n')
    .toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

/**
 * フィルタ条件に合う実験だけを返す（検索語・分野・テーマ・体験状態のすべてを満たすもの）。
 * doneIds は体験済み実験のID集合（store.labExperiences のキー）
 */
export function filterLabs(labs: readonly Lab[], filter: LabFilter, doneIds: ReadonlySet<string>): Lab[] {
  const terms = queryTerms(filter.q)
  return labs.filter((lab) => {
    if (!labMatchesQuery(lab, terms)) return false
    if (filter.field !== 'all' && lab.fieldId !== filter.field) return false
    if (filter.theme !== 'all' && lab.themeId !== filter.theme) return false
    if (filter.status === 'done' && !doneIds.has(lab.id)) return false
    if (filter.status === 'undone' && doneIds.has(lab.id)) return false
    return true
  })
}
