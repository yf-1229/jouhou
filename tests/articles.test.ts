import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import App from '../src/App'
import { StoreProvider } from '../src/lib/store'
import { articles } from '../src/content/articles'
import { questions } from '../src/content/questions'
import { terms } from '../src/content/terms'
import { LABS } from '../src/labs/index'
import { FIELD_IDS } from '../src/lib/fields'

/** 実際のルーティング（App）で指定パスを描画する（tests/pages.test.ts と同じ流儀） */
const renderAt = (path: string) =>
  renderToStaticMarkup(
    createElement(
      StoreProvider,
      null,
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
    ),
  )

/** サイト内の実在するルートだけを集めたセット（内部リンク検証用） */
const validPaths = () => {
  const set = new Set(['/', '/fields', '/labs', '/quiz', '/terms', '/articles', '/records', '/settings'])
  for (const f of FIELD_IDS) set.add(`/fields/${f}`)
  for (const l of LABS) set.add(`/labs/${l.id}`)
  for (const q of questions) set.add(`/quiz/${q.id}`)
  for (const t of terms) set.add(`/terms/${t.id}`)
  for (const a of articles) set.add(`/articles/${a.slug}`)
  return set
}

describe('対策記事コンテンツ（整合性）', () => {
  it('記事が3本以上ある', () => {
    expect(articles.length).toBeGreaterThanOrEqual(3)
  })

  it('slug が重複せず kebab-case', () => {
    const slugs = articles.map((a) => a.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
  })

  it('title と description が存在し、長さが妥当（description は120字前後）', () => {
    for (const a of articles) {
      expect(a.title.length, `${a.slug} の title`).toBeGreaterThanOrEqual(10)
      expect(a.title.length, `${a.slug} の title`).toBeLessThanOrEqual(70)
      expect(a.description.length, `${a.slug} の description`).toBeGreaterThanOrEqual(80)
      expect(a.description.length, `${a.slug} の description`).toBeLessThanOrEqual(160)
    }
  })

  it('見出し構造: h1相当のtitleと、各セクションにh2相当のheadingがある', () => {
    for (const a of articles) {
      expect(a.sections.length).toBeGreaterThanOrEqual(2)
      for (const sec of a.sections) {
        expect(sec.heading.length).toBeGreaterThanOrEqual(2)
        expect(sec.paragraphs.length).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('関連実験ID・関連問題ID・関連用語IDがすべて実在する', () => {
    const labIds = new Set(LABS.map((l) => l.id))
    const questionIds = new Set(questions.map((q) => q.id))
    const termIds = new Set(terms.map((t) => t.id))
    for (const a of articles) {
      for (const id of a.relatedLabIds) expect(labIds.has(id), `${a.slug}: 実験 ${id}`).toBe(true)
      for (const id of a.relatedQuestionIds) expect(questionIds.has(id), `${a.slug}: 問題 ${id}`).toBe(true)
      for (const id of a.relatedTermIds) expect(termIds.has(id), `${a.slug}: 用語 ${id}`).toBe(true)
    }
  })

  it('本文中の内部リンク先がすべて実在するルートを指す', () => {
    const paths = validPaths()
    for (const a of articles) {
      for (const sec of a.sections) {
        for (const link of sec.links ?? []) {
          expect(paths.has(link.to), `${a.slug}: リンク先 ${link.to}`).toBe(true)
        }
      }
    }
  })
})

describe('対策記事ページの描画（SSR静的描画）', () => {
  it('一覧 /articles に全記事のタイトルが出る', () => {
    const html = renderAt('/articles')
    expect(html).not.toContain('お探しのページは見つかりませんでした')
    for (const a of articles) {
      expect(html).toContain(a.title)
    }
  })

  it('各記事詳細 /articles/:slug が描画でき、本文と関連コンテンツへのリンクを含む', () => {
    for (const a of articles) {
      const html = renderAt(`/articles/${a.slug}`)
      expect(html, a.slug).not.toContain('お探しのページは見つかりませんでした')
      expect(html, a.slug).toContain(a.title)
      expect(html, a.slug).toContain(a.sections[0].heading)
      // 関連実験への内部リンクが描画されている
      expect(html, a.slug).toContain(`/labs/${a.relatedLabIds[0]}`)
      expect(html, a.slug).toContain(`/quiz/${a.relatedQuestionIds[0]}`)
      expect(html, a.slug).toContain(`/terms/${a.relatedTermIds[0]}`)
    }
  })

  it('存在しないslugでは404画面を出す', () => {
    const html = renderAt('/articles/xxx-unknown')
    expect(html).toContain('お探しのページは見つかりませんでした')
  })

  it('フッターに対策記事一覧への導線が1つある', () => {
    const html = renderAt('/')
    const matches = html.match(/href="\/articles"/g) ?? []
    expect(matches.length).toBe(1)
  })
})

describe('index.html の canonical', () => {
  it('canonical が https://jouhou.branchead.com/ を指す', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    expect(html).toContain('<link rel="canonical" href="https://jouhou.branchead.com/" />')
  })
})
