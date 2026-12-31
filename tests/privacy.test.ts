import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { StoreProvider } from '../src/lib/store'

/** 実際のルーティング（App）で指定パスを描画する（tests/pages.test.ts と同じ方式） */
const renderAt = (path: string) =>
  renderToStaticMarkup(
    createElement(
      StoreProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
    ),
  )

describe('プライバシーポリシーページ（Issue #42）', () => {
  it('/privacy がプライバシーポリシーとして描画される（404にならない）', () => {
    const html = renderAt('/privacy')
    expect(html).not.toContain('お探しのページは見つかりませんでした')
    expect(html).toContain('プライバシーポリシー')
    expect(html).toContain('制定日: 2026-12-31')
    expect(html).toContain('最終改定日: 2026-12-31')
  })

  it('共通フッターに /privacy への導線がある', () => {
    for (const path of ['/', '/quiz', '/settings']) {
      const html = renderAt(path)
      expect(html, path).toContain('href="/privacy"')
      expect(html, path).toContain('プライバシーポリシー')
    }
  })

  it('sitemap.xml に /privacy が含まれる', () => {
    const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
    expect(sitemapXml).toContain('<loc>https://jouhou.branchead.com/privacy</loc>')
  })
})
