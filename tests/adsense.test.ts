import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ADSENSE_SCRIPT_ORIGIN,
  adsenseScriptUrl,
  getAdsenseConfig,
  parseNonPersonalized,
  parsePublisherId,
  parseSlotId,
  resolveAdSlot,
} from '../src/lib/adsense'
import { AdSlot } from '../src/components/AdSlot'
import App from '../src/App'
import { StoreProvider } from '../src/lib/store'

const renderAt = (path: string) =>
  renderToStaticMarkup(
    createElement(
      StoreProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
    ),
  )

describe('AdSense 設定値の検証（形式チェックとフォールバック判定）', () => {
  it('publisher ID は ca-pub- + 数字（8〜20桁）のときのみ有効', () => {
    expect(parsePublisherId('ca-pub-1234567890123456')).toBe('ca-pub-1234567890123456')
    expect(parsePublisherId('ca-pub-12345678')).toBe('ca-pub-12345678')
    expect(parsePublisherId('  ca-pub-1234567890123456  ')).toBe('ca-pub-1234567890123456')
    expect(parsePublisherId('pub-1234567890123456')).toBeNull()
    expect(parsePublisherId('ca-pub-')).toBeNull()
    expect(parsePublisherId('ca-pub-abcdefghijklmnop')).toBeNull()
    expect(parsePublisherId('ca-pub-123')).toBeNull()
    expect(parsePublisherId('')).toBeNull()
    expect(parsePublisherId(undefined)).toBeNull()
    expect(parsePublisherId(null)).toBeNull()
  })

  it('slot ID は数字（6〜20桁）のときのみ有効', () => {
    expect(parseSlotId('1234567890')).toBe('1234567890')
    expect(parseSlotId(' 123456 ')).toBe('123456')
    expect(parseSlotId('123')).toBeNull()
    expect(parseSlotId('12a456789')).toBeNull()
    expect(parseSlotId('')).toBeNull()
    expect(parseSlotId(undefined)).toBeNull()
  })

  it('nonPersonalized は \'true\' のときだけ有効（デフォルトは通常動作）', () => {
    expect(parseNonPersonalized('true')).toBe(true)
    expect(parseNonPersonalized(' true ')).toBe(true)
    expect(parseNonPersonalized('1')).toBe(false)
    expect(parseNonPersonalized('false')).toBe(false)
    expect(parseNonPersonalized(undefined)).toBe(false)
  })

  it('resolveAdSlot: publisher と slot の両方が有効なときだけ enabled', () => {
    expect(resolveAdSlot('ca-pub-1234567890123456', '1234567890')).toEqual({
      enabled: true,
      publisherId: 'ca-pub-1234567890123456',
      slotId: '1234567890',
    })
    expect(resolveAdSlot(null, '1234567890').enabled).toBe(false)
    expect(resolveAdSlot('ca-pub-1234567890123456', undefined).enabled).toBe(false)
    expect(resolveAdSlot('ca-pub-不正', 'abc').enabled).toBe(false)
  })

  it('getAdsenseConfig: 枠ごとに独立してフォールバックする', () => {
    const full = getAdsenseConfig({
      VITE_ADSENSE_PUBLISHER_ID: 'ca-pub-1234567890123456',
      VITE_ADSENSE_SLOT_HOME_1: '1111111111',
      VITE_ADSENSE_SLOT_HOME_2: '2222222222',
      VITE_ADSENSE_NON_PERSONALIZED: 'true',
    })
    expect(full.publisherId).toBe('ca-pub-1234567890123456')
    expect(full.nonPersonalized).toBe(true)
    expect(full.slots['home-1']).toEqual({ enabled: true, publisherId: 'ca-pub-1234567890123456', slotId: '1111111111' })
    expect(full.slots['home-2']).toEqual({ enabled: true, publisherId: 'ca-pub-1234567890123456', slotId: '2222222222' })

    const empty = getAdsenseConfig({})
    expect(empty.publisherId).toBeNull()
    expect(empty.nonPersonalized).toBe(false)
    expect(empty.slots['home-1'].enabled).toBe(false)
    expect(empty.slots['home-2'].enabled).toBe(false)

    const partial = getAdsenseConfig({
      VITE_ADSENSE_PUBLISHER_ID: 'ca-pub-1234567890123456',
      VITE_ADSENSE_SLOT_HOME_1: '1111111111',
    })
    expect(partial.slots['home-1'].enabled).toBe(true)
    expect(partial.slots['home-2'].enabled).toBe(false)

    const badPublisher = getAdsenseConfig({
      VITE_ADSENSE_PUBLISHER_ID: 'pub-xxx',
      VITE_ADSENSE_SLOT_HOME_1: '1111111111',
      VITE_ADSENSE_SLOT_HOME_2: '2222222222',
    })
    expect(badPublisher.slots['home-1'].enabled).toBe(false)
    expect(badPublisher.slots['home-2'].enabled).toBe(false)
  })

  it('adsenseScriptUrl: client に publisher ID を付けた adsbygoogle.js の URL', () => {
    expect(adsenseScriptUrl('ca-pub-1234567890123456')).toBe(
      `${ADSENSE_SCRIPT_ORIGIN}/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456`,
    )
    expect(ADSENSE_SCRIPT_ORIGIN).toBe('https://pagead2.googlesyndication.com')
  })
})

describe('AdSlot の描画（ID未設定でPRフォールバック・設定時は広告枠）', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('未設定時は「PR」表示の自社プロモ枠になり、adsbygoogle の ins タグを出さない', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', '')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_1', '')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_2', '')
    const html = renderToStaticMarkup(createElement(AdSlot, { slotKey: 'home-1' }))
    expect(html).toContain('PR')
    expect(html).toContain('https://cycload.branchead.com')
    expect(html).toContain('https://oyster.branchead.com')
    expect(html).toContain('https://branchead.com')
    expect(html).not.toContain('adsbygoogle')
    expect(html).not.toContain('<ins')
  })

  it('設定時は「広告」ラベル＋ ins タグ。自動広告の設定（enable_page_level_ads 等）は入らない', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', 'ca-pub-1234567890123456')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_1', '1234567890')
    const html = renderToStaticMarkup(createElement(AdSlot, { slotKey: 'home-1' }))
    expect(html).toContain('広告')
    expect(html).toContain('class="adsbygoogle"')
    expect(html).toContain('data-ad-client="ca-pub-1234567890123456"')
    expect(html).toContain('data-ad-slot="1234567890"')
    expect(html).toContain('data-ad-format="auto"')
    expect(html).not.toContain('enable_page_level_ads')
    expect(html).not.toContain('>PR<')
  })

  it('publisher ID が不正なら slot があってもフォールバック（壊れた ins を出さない）', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', 'pub-xxx')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_2', '1234567890')
    const html = renderToStaticMarkup(createElement(AdSlot, { slotKey: 'home-2' }))
    expect(html).not.toContain('adsbygoogle')
    expect(html).not.toContain('<ins')
    expect(html).toContain('PR')
  })

  it('slot ID が未設定ならその枠だけフォールバックする', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', 'ca-pub-1234567890123456')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_1', '1234567890')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_2', 'abc')
    const upper = renderToStaticMarkup(createElement(AdSlot, { slotKey: 'home-1' }))
    const lower = renderToStaticMarkup(createElement(AdSlot, { slotKey: 'home-2' }))
    expect(upper).toContain('adsbygoogle')
    expect(lower).toContain('PR')
    expect(lower).not.toContain('<ins')
  })
})

describe('広告枠の配置（ホームのみ・1ページ最大2枠）', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('ホーム（/）には広告枠がちょうど2つあり、未設定時は両方 PR 枠', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', '')
    const html = renderAt('/')
    expect(html.match(/>PR</g)).toHaveLength(2)
    expect(html).not.toContain('adsbygoogle')
  })

  it('ホーム以外（演習一覧・問題画面など）には広告枠を出さない', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', '')
    for (const path of ['/quiz', '/quiz/q-soc-1', '/labs', '/terms', '/records', '/settings', '/fields', '/nonexistent-xyz']) {
      const html = renderAt(path)
      expect(html, path).not.toContain('>PR<')
      expect(html, path).not.toContain('adsbygoogle')
    }
  })

  it('設定時はホームに ins が2つ（広告スクリプト読み込みは画面に近づいてからのみ）', () => {
    vi.stubEnv('VITE_ADSENSE_PUBLISHER_ID', 'ca-pub-1234567890123456')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_1', '1111111111')
    vi.stubEnv('VITE_ADSENSE_SLOT_HOME_2', '2222222222')
    const html = renderAt('/')
    expect(html.match(/class="adsbygoogle"/g)).toHaveLength(2)
    expect(html).toContain('data-ad-slot="1111111111"')
    expect(html).toContain('data-ad-slot="2222222222"')
    expect(html).not.toContain('enable_page_level_ads')
    // SSR時点ではスクリプトタグを埋め込まない（遅延読み込み）
    expect(html).not.toContain('pagead2.googlesyndication.com')
  })
})
