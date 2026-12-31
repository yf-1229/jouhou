/**
 * 学習記録ストア（仕様書 §9）
 * - localStorage に永続化（schemaVersion を保持し、将来の端末間同期に備える）
 * - データ消去対策として JSON エクスポート／インポートを提供
 * - 「後で解く」フラグ・テーマは Store 本体のスキーマ外として別キーで管理
 */
import { z } from 'zod'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { calcStreak, todayJst } from './dates'
import { FIELD_IDS, isFieldId } from './fields'
import { LABS } from '../labs'
import { nextReviewState, reviewStateSchema, type ReviewState } from './spacedRepetition'
import { parseTargetDate } from './targetDate'

/* ---------- スキーマ ---------- */

export const sessionSchema = z.object({
  date: z.string(),
  fieldId: z.string(),
  correct: z.number().int().min(0),
  total: z.number().int().min(1),
})

export const attemptSchema = z.object({
  questionId: z.string(),
  correct: z.boolean(),
  at: z.string(),
  /** 選んだ選択肢番号（0〜3。Issue #12 誤答パターン診断用）。旧形式の記録には無いため optional（後方互換） */
  choice: z.number().int().min(0).max(3).optional(),
})

export const termReviewSchema = z.object({
  confidence: z.enum(['known', 'unsure']),
  lastSeen: z.string(),
})

export const labExperienceSchema = z.object({
  /** 初めて操作した日時（ISO 8601 文字列） */
  firstTriedAt: z.string(),
})

export const storeSchema = z.object({
  schemaVersion: z.literal(1),
  sessions: z.array(sessionSchema),
  attempts: z.array(attemptSchema),
  termReviews: z.record(termReviewSchema),
  /** 間隔反復の復習状態（Issue #11）。旧形式の記録には無いため default で補う（後方互換） */
  reviews: z.record(reviewStateSchema).default({}),
  /** 実験の体験記録（Issue #16）。旧形式の記録には無いため default で補う（後方互換） */
  labExperiences: z.record(labExperienceSchema).default({}),
  /** 目標日（試験日。YYYY-MM-DD）。Issue #28。未設定ならキー自体を持たない（旧形式のまま） */
  targetDate: z.string().optional(),
})

export type Store = z.infer<typeof storeSchema>
export type Session = z.infer<typeof sessionSchema>
export type Attempt = z.infer<typeof attemptSchema>
export type TermReview = z.infer<typeof termReviewSchema>
export type LabExperience = z.infer<typeof labExperienceSchema>
export type { ReviewState }

export const settingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']),
  /** 文字サイズ（未設定なら default。昔のデータもそのまま読み込める） */
  textSize: z.enum(['default', 'large']).optional(),
})
export type Settings = z.infer<typeof settingsSchema>

/* ---------- localStorage ---------- */

const STORE_KEY = 'jouhou.store.v1'
const SETTINGS_KEY = 'jouhou.settings.v1'
const LATER_KEY = 'jouhou.quiz.later.v1'

/** 破損した記録の退避先キーの接尾辞（例: jouhou.store.v1.corrupt） */
export const CORRUPT_KEY_SUFFIX = '.corrupt'

/** localStorage 互換の最小インターフェース（テストでは差し替えて使う） */
export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

export function emptyStore(): Store {
  return storeSchema.parse({ schemaVersion: 1, sessions: [], attempts: [], termReviews: {} })
}

/**
 * JSON + zod で読み込む純粋関数（Issue #31）。
 * パース失敗時は、元の生文字列を `<key>.corrupt`（例: jouhou.store.v1.corrupt）に
 * 退避してから fallback を返す。退避自体の失敗は無視する。正常時・キー不在時は退避しない。
 */
export function loadFromStorage<T>(
  storage: StorageLike,
  key: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  fallback: T,
): T {
  let raw: string | null
  try {
    raw = storage.getItem(key)
  } catch {
    /* 一部環境では localStorage のアクセス自体が SecurityError を投げる */
    return fallback
  }
  if (raw == null) return fallback
  try {
    return schema.parse(JSON.parse(raw))
  } catch {
    try {
      storage.setItem(key + CORRUPT_KEY_SUFFIX, raw)
    } catch {
      /* 退避もできない環境（容量超過など）ではそのまま諦める */
    }
    return fallback
  }
}

/**
 * JSON で保存する純粋関数（Issue #31）。
 * 保存に失敗した場合（quota 超過・プライベートモード等）は false を返す。
 * 失敗を握りつぶさず、呼び出し側が検知してユーザーへ通知できるようにする。
 */
export function saveToStorage<T>(storage: StorageLike, key: string, value: T): boolean {
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** ブラウザの localStorage。テスト環境や、localStorage の参照自体が例外を投げる環境では no-op の代替を返す */
function defaultStorage(): StorageLike {
  try {
    if (typeof localStorage !== 'undefined') return localStorage
  } catch {
    /* localStorage の getter が SecurityError を投げる環境がある */
  }
  return { getItem: () => null, setItem: () => {} }
}

/* ---------- Context ---------- */

type StoreContextValue = {
  store: Store
  settings: Settings
  later: string[]
  /** 保存（localStorage の quota 超過など）に一度でも失敗したら true。ユーザーへ一度だけ通知する（Issue #31） */
  saveError: boolean
  /** 学習活性日（演習・用語復習のいずれかがあった日付）の一覧 */
  activityDates: string[]
  streak: number
  todayActive: boolean
  recordAttempt: (fieldId: string, questionId: string, correct: boolean, choice?: number) => void
  reviewTerm: (termId: string, confidence: 'known' | 'unsure') => void
  /** 実験ページで初回操作を検知したときに「体験済み」を記録する（Issue #16） */
  recordLabExperience: (labId: string) => void
  /** 目標日（試験日）を登録・変更する。null または不正な文字列で解除（Issue #28） */
  setTargetDate: (date: string | null) => void
  toggleLater: (questionId: string) => void
  setTheme: (theme: Settings['theme']) => void
  setTextSize: (size: NonNullable<Settings['textSize']>) => void
  exportJson: () => string
  importJson: (json: string) => { ok: true } | { ok: false; error: string }
  resetData: () => void
}

const StoreContext = createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store>(() =>
    loadFromStorage(defaultStorage(), STORE_KEY, storeSchema, emptyStore()),
  )
  const [settings, setSettings] = useState<Settings>(() =>
    loadFromStorage(
      defaultStorage(),
      SETTINGS_KEY,
      settingsSchema,
      settingsSchema.parse({ theme: 'system' }),
    ),
  )
  const [later, setLater] = useState<string[]>(() =>
    loadFromStorage(defaultStorage(), LATER_KEY, z.array(z.string()), []),
  )
  /* 保存失敗を一度だけ検知して保持する（Issue #31）。アプリは動作し続ける */
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    if (!saveToStorage(defaultStorage(), STORE_KEY, store)) setSaveError(true)
  }, [store])
  useEffect(() => {
    if (!saveToStorage(defaultStorage(), SETTINGS_KEY, settings)) setSaveError(true)
  }, [settings])
  useEffect(() => {
    if (!saveToStorage(defaultStorage(), LATER_KEY, later)) setSaveError(true)
  }, [later])

  /* テーマを <html data-theme> に反映（system は CSS の media query に任せる） */
  useEffect(() => {
    if (settings.theme === 'system') {
      delete document.documentElement.dataset.theme
    } else {
      document.documentElement.dataset.theme = settings.theme
    }
  }, [settings.theme])

  /* 文字サイズを <html data-text-size> に反映（未設定・default は CSS の基本サイズ） */
  useEffect(() => {
    if (settings.textSize === 'large') {
      document.documentElement.dataset.textSize = 'large'
    } else {
      delete document.documentElement.dataset.textSize
    }
  }, [settings.textSize])

  const today = todayJst()

  const recordAttempt = useCallback(
    (fieldId: string, questionId: string, correct: boolean, choice?: number) => {
      const date = todayJst()
      const at = new Date().toISOString()
      setStore((prev) => applyAttempt(prev, fieldId, questionId, correct, at, date, choice))
    },
    [],
  )

  const reviewTerm = useCallback((termId: string, confidence: 'known' | 'unsure') => {
    setStore((prev) => ({
      ...prev,
      termReviews: {
        ...prev.termReviews,
        [termId]: { confidence, lastSeen: todayJst() },
      },
    }))
  }, [])

  const recordLabExperience = useCallback((labId: string) => {
    setStore((prev) => withLabExperience(prev, labId, new Date().toISOString()))
  }, [])

  const setTargetDate = useCallback((date: string | null) => {
    setStore((prev) => withTargetDate(prev, date))
  }, [])

  const toggleLater = useCallback((questionId: string) => {
    setLater((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId],
    )
  }, [])

  const setTheme = useCallback((theme: Settings['theme']) => {
    setSettings((prev) => ({ ...prev, theme }))
  }, [])

  const setTextSize = useCallback((textSize: NonNullable<Settings['textSize']>) => {
    setSettings((prev) => ({ ...prev, textSize }))
  }, [])

  const exportJson = useCallback(() => JSON.stringify(store, null, 2), [store])

  const importJson = useCallback((json: string) => {
    try {
      const parsed = storeSchema.parse(JSON.parse(json))
      if (parsed.schemaVersion !== 1) {
        return { ok: false as const, error: '対応していないデータバージョンです。' }
      }
      setStore(parsed)
      return { ok: true as const }
    } catch {
      return { ok: false as const, error: '読み込めないファイルです。形式を確認してください。' }
    }
  }, [])

  const resetData = useCallback(() => {
    setStore(emptyStore())
    setLater([])
  }, [])

  const activityDates = useMemo(() => {
    const dates = new Set<string>()
    for (const s of store.sessions) if (s.total > 0) dates.add(s.date)
    for (const r of Object.values(store.termReviews)) dates.add(r.lastSeen)
    return [...dates]
  }, [store])

  const { streak, todayActive } = useMemo(() => calcStreak(activityDates, today), [activityDates, today])

  const value = useMemo<StoreContextValue>(
    () => ({
      store,
      settings,
      later,
      saveError,
      activityDates,
      streak,
      todayActive,
      recordAttempt,
      reviewTerm,
      recordLabExperience,
      setTargetDate,
      toggleLater,
      setTheme,
      setTextSize,
      exportJson,
      importJson,
      resetData,
    }),
    [
      store,
      settings,
      later,
      saveError,
      activityDates,
      streak,
      todayActive,
      recordAttempt,
      reviewTerm,
      recordLabExperience,
      setTargetDate,
      toggleLater,
      setTheme,
      setTextSize,
      exportJson,
      importJson,
      resetData,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('StoreProvider の外で useStore は使えません')
  return ctx
}

/** 分野ごとの解答進捗（0..1）を求める。questionIds はその分野の全問題ID */
export function fieldProgress(store: Store, questionIds: readonly string[]): number {
  if (questionIds.length === 0) return 0
  const ids = new Set(questionIds)
  const answered = new Set(
    store.attempts.filter((a) => ids.has(a.questionId)).map((a) => a.questionId),
  ).size
  return Math.min(1, answered / questionIds.length)
}

/**
 * 解答を1件記録する純粋関数（Issue #12 で choice を追加）。sessions の集計と間隔反復の
 *復習状態も更新する。recordAttempt からのみ使う。
 */
export function applyAttempt(
  prev: Store,
  fieldId: string,
  questionId: string,
  correct: boolean,
  at: string,
  date: string,
  choice?: number,
): Store {
  const attempt: Attempt = { questionId, correct, at, ...(choice != null ? { choice } : {}) }
  const sessions = [...prev.sessions]
  const idx = sessions.findIndex((s) => s.date === date && s.fieldId === fieldId)
  if (idx >= 0) {
    const s = sessions[idx]
    sessions[idx] = {
      ...s,
      correct: s.correct + (correct ? 1 : 0),
      total: s.total + 1,
    }
  } else {
    sessions.push({ date, fieldId, correct: correct ? 1 : 0, total: 1 })
  }
  /* 間隔反復: 解答のたびに次回出題日を更新する（Issue #11） */
  const reviews = {
    ...prev.reviews,
    [questionId]: nextReviewState(prev.reviews[questionId], correct, date),
  }
  return { ...prev, attempts: [...prev.attempts, attempt], sessions, reviews }
}

/**
 * 実験の初回操作を体験記録に追加する（純粋関数・Issue #16）。
 * 記録済みの実験は元の firstTriedAt を維持し、呼ぶたびに重複して増えない。
 */
export function withLabExperience(store: Store, labId: string, at: string): Store {
  if (store.labExperiences[labId]) return store
  return {
    ...store,
    labExperiences: { ...store.labExperiences, [labId]: { firstTriedAt: at } },
  }
}

/**
 * 体験済みの実験数（一覧バッジや進捗表示で使う・Issue #16）。
 * 現存する実験（LABS）のIDだけを数え、「体験済み X / 全 Y」で X が Y を超えないようにする。
 */
export function labExperienceCount(store: Store): number {
  const ids = new Set(LABS.map((l) => l.id))
  return Object.keys(store.labExperiences).filter((id) => ids.has(id)).length
}

/**
 * 目標日（試験日）を記録に設定する（純粋関数・Issue #28）。
 * 有効な日付なら targetDate を設定し、null または不正な文字列ならキーごと取り除く
 * （未設定時はキー自体を持たないため、過去の記録の形式がそのまま保たれる）。
 */
export function withTargetDate(store: Store, targetDate: string | null): Store {
  const parsed = parseTargetDate(targetDate)
  if (parsed == null) {
    if (store.targetDate == null) return store
    const next = { ...store }
    delete next.targetDate
    return next
  }
  return { ...store, targetDate: parsed }
}

/** 分野ごとの正答率（sessions から集計） */
export function fieldAccuracy(
  store: Store,
): Record<string, { correct: number; total: number }> {
  const acc: Record<string, { correct: number; total: number }> = {}
  for (const id of FIELD_IDS) acc[id] = { correct: 0, total: 0 }
  for (const s of store.sessions) {
    if (isFieldId(s.fieldId) && acc[s.fieldId]) {
      acc[s.fieldId].correct += s.correct
      acc[s.fieldId].total += s.total
    }
  }
  return acc
}
