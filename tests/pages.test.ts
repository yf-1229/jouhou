import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { StoreProvider } from '../src/lib/store'

/** 実際のルーティング（App）で指定パスを描画する */
const renderAt = (path: string) =>
  renderToStaticMarkup(
    createElement(
      StoreProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
    ),
  )

describe('404ページ（Issue #6）', () => {
  it('存在しないパスでは404画面が出て、トップへ無言でリダイレクトされない', () => {
    const html = renderAt('/nonexistent-test-xyz')
    expect(html).toContain('404')
    expect(html).toContain('お探しのページは見つかりませんでした')
    // 迷子になりにくいよう、主要ページへの導線がある
    expect(html).toContain('/fields')
    expect(html).toContain('/quiz')
    expect(html).toContain('/labs')
    expect(html).toContain('/terms')
  })

  it('存在しない問題IDでも404画面を出す', () => {
    const html = renderAt('/quiz/q-xxx-unknown')
    expect(html).toContain('お探しのページは見つかりませんでした')
  })

  it('存在しない用語IDでも404画面を出す', () => {
    const html = renderAt('/terms/xxx-unknown')
    expect(html).toContain('お探しのページは見つかりませんでした')
  })

  it('存在しない分野IDでも404画面を出す', () => {
    const html = renderAt('/fields/xxx-unknown')
    expect(html).toContain('お探しのページは見つかりませんでした')
  })

  it('存在するパスは従来どおり描画される（404にならない）', () => {
    for (const path of ['/', '/quiz', '/terms', '/fields', '/labs', '/records', '/settings', '/privacy']) {
      const html = renderAt(path)
      expect(html, path).not.toContain('お探しのページは見つかりませんでした')
    }
  })

  it('存在する詳細ページも従来どおり描画される', () => {
    for (const path of ['/quiz/q-soc-1', '/terms/digital-data', '/fields/society']) {
      const html = renderAt(path)
      expect(html, path).not.toContain('お探しのページは見つかりませんでした')
    }
  })
})
