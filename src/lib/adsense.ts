/**
 * Google AdSense（手動配置）の設定検証と遅延読み込み。
 *
 * - publisher ID / slot ID が未設定・形式不正の枠は広告スクリプトを一切読まず、
 *   自社プロモーション（PR枠）にフォールバックする（壊れた ins タグを出さない）。
 * - 自動広告（enable_page_level_ads 等）は使わない。手動配置の ins のみ。
 * - adsbygoogle.js は IntersectionObserver で枠が画面に近づいてから1回だけ読み込む。
 */

/** AdSense publisher ID の形式（ca-pub- + 数字） */
const PUBLISHER_ID_PATTERN = /^ca-pub-\d{8,20}$/
/** 広告スロット ID の形式（数字のみ） */
const SLOT_ID_PATTERN = /^\d{6,20}$/

/** adsbygoogle.js の配信元 */
export const ADSENSE_SCRIPT_ORIGIN = 'https://pagead2.googlesyndication.com'

/** 広告枠の識別子（ホーム1枠目=上部付近、2枠目=下部） */
export type AdSlotKey = 'home-1' | 'home-2'

export interface AdSlotConfig {
  /** publisher と slot の両方が有効なときのみ true（このときだけ ins を出す） */
  enabled: boolean
  publisherId: string | null
  slotId: string | null
}

export interface AdsenseConfig {
  publisherId: string | null
  /** VITE_ADSENSE_NON_PERSONALIZED=true のとき requestNonPersonalizedAds=1 を立てる */
  nonPersonalized: boolean
  slots: Record<AdSlotKey, AdSlotConfig>
}

/** テストしやすいよう、環境変数の読み取りはこの型で受ける */
export interface AdsenseEnv {
  VITE_ADSENSE_PUBLISHER_ID?: string
  VITE_ADSENSE_SLOT_HOME_1?: string
  VITE_ADSENSE_SLOT_HOME_2?: string
  VITE_ADSENSE_NON_PERSONALIZED?: string
}

export function parsePublisherId(raw: string | undefined | null): string | null {
  const v = raw?.trim()
  return v && PUBLISHER_ID_PATTERN.test(v) ? v : null
}

export function parseSlotId(raw: string | undefined | null): string | null {
  const v = raw?.trim()
  return v && SLOT_ID_PATTERN.test(v) ? v : null
}

/** 'true' のときだけ NPA（パーソナライズ広告抑制）。デフォルトは通常動作 */
export function parseNonPersonalized(raw: string | undefined | null): boolean {
  return raw?.trim() === 'true'
}

/** 枠ごとのフォールバック判定。publisher が無効なら slot が有効でも広告は出さない */
export function resolveAdSlot(publisherId: string | null, slotRaw: string | undefined): AdSlotConfig {
  const slotId = parseSlotId(slotRaw)
  return { enabled: publisherId !== null && slotId !== null, publisherId, slotId }
}

export function getAdsenseConfig(env: AdsenseEnv): AdsenseConfig {
  const publisherId = parsePublisherId(env.VITE_ADSENSE_PUBLISHER_ID)
  return {
    publisherId,
    nonPersonalized: parseNonPersonalized(env.VITE_ADSENSE_NON_PERSONALIZED),
    slots: {
      'home-1': resolveAdSlot(publisherId, env.VITE_ADSENSE_SLOT_HOME_1),
      'home-2': resolveAdSlot(publisherId, env.VITE_ADSENSE_SLOT_HOME_2),
    },
  }
}

/** ビルド時環境変数（import.meta.env）から読む */
export function readAdsenseConfig(): AdsenseConfig {
  return getAdsenseConfig({
    VITE_ADSENSE_PUBLISHER_ID: import.meta.env.VITE_ADSENSE_PUBLISHER_ID,
    VITE_ADSENSE_SLOT_HOME_1: import.meta.env.VITE_ADSENSE_SLOT_HOME_1,
    VITE_ADSENSE_SLOT_HOME_2: import.meta.env.VITE_ADSENSE_SLOT_HOME_2,
    VITE_ADSENSE_NON_PERSONALIZED: import.meta.env.VITE_ADSENSE_NON_PERSONALIZED,
  })
}

export function adsenseScriptUrl(publisherId: string): string {
  return `${ADSENSE_SCRIPT_ORIGIN}/pagead/js/adsbygoogle.js?client=${encodeURIComponent(publisherId)}`
}

/* publisher ID ごとに1回だけ読み込む（複数枠でスクリプトを共有する） */
const scriptPromises = new Map<string, Promise<void>>()

export function loadAdSenseScript(publisherId: string): Promise<void> {
  const cached = scriptPromises.get(publisherId)
  if (cached) return cached
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src = adsenseScriptUrl(publisherId)
    script.onload = () => resolve()
    script.onerror = () => {
      /* 失敗時は再挑戦できるようキャッシュを消す */
      scriptPromises.delete(publisherId)
      reject(new Error(`AdSense script failed to load: ${publisherId}`))
    }
    document.head.appendChild(script)
  })
  scriptPromises.set(publisherId, promise)
  return promise
}

/** 枠が画面に近づいたときに1回だけ呼ぶ。スクリプト読み込み後に adsbygoogle.push する */
export async function requestAd(publisherId: string, nonPersonalized: boolean): Promise<void> {
  await loadAdSenseScript(publisherId)
  const queue = (window.adsbygoogle = window.adsbygoogle || [])
  if (nonPersonalized) queue.requestNonPersonalizedAds = 1
  queue.push({})
}
