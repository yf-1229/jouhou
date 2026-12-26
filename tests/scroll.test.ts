import { describe, expect, it } from 'vitest'
import { shouldScrollToTop, type ScrollLocation } from '../src/lib/scroll'

const loc = (pathname: string, search = '', hash = ''): ScrollLocation => ({ pathname, search, hash })

describe('shouldScrollToTop（Issue #9）', () => {
  it('pathname が変わる PUSH 遷移では先頭へスクロールする', () => {
    expect(shouldScrollToTop(loc('/quiz'), loc('/records'), 'PUSH')).toBe(true)
  })

  it('pathname が変わる REPLACE 遷移でも先頭へスクロールする', () => {
    expect(shouldScrollToTop(loc('/quiz'), loc('/terms'), 'REPLACE')).toBe(true)
  })

  it('POP（戻る/進む）ではスクロールしない', () => {
    expect(shouldScrollToTop(loc('/quiz'), loc('/records'), 'POP')).toBe(false)
  })

  it('クエリのみの変化（同じ pathname）ではスクロールしない', () => {
    expect(shouldScrollToTop(loc('/quiz', ''), loc('/quiz', '?status=due'), 'PUSH')).toBe(false)
  })

  it('ハッシュ付き遷移ではスクロールしない', () => {
    expect(shouldScrollToTop(loc('/terms'), loc('/terms', '', '#abc'), 'PUSH')).toBe(false)
  })

  it('初回表示（prev=null）ではスクロールしない', () => {
    expect(shouldScrollToTop(null, loc('/'), 'PUSH')).toBe(false)
  })
})
