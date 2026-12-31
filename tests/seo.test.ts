import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { FIELD_IDS } from '../src/lib/fields'
import { LABS } from '../src/labs/index'
import { questions } from '../src/content/questions'
import { terms } from '../src/content/terms'
import { articles } from '../src/content/articles'

const BASE = 'https://jouhou.branchead.com'

const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')
const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')

const sitemapUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const sitemapPaths = sitemapUrls.map((u) => new URL(u).pathname)

/** 公開対象として期待するパス（コンテンツ定義から組み立て） */
const expectedPaths = [
  '/',
  '/fields',
  ...FIELD_IDS.map((id) => `/fields/${id}`),
  '/labs',
  ...LABS.map((l) => `/labs/${l.id}`),
  '/quiz',
  ...questions.map((q) => `/quiz/${q.id}`),
  '/terms',
  ...terms.map((t) => `/terms/${t.id}`),
  '/articles',
  ...articles.map((a) => `/articles/${a.slug}`),
  '/privacy',
]

describe('robots.txt', () => {
  it('sitemap.xml のURLを指している', () => {
    expect(robots).toContain(`Sitemap: ${BASE}/sitemap.xml`)
  })

  it('/admin と /dev/ を Disallow している', () => {
    expect(robots).toMatch(/^Disallow:\s*\/admin\s*$/m)
    expect(robots).toMatch(/^Disallow:\s*\/dev\/\s*$/m)
  })
})

describe('sitemap.xml', () => {
  it('すべてのURLが https://jouhou.branchead.com 起点で、重複がない', () => {
    expect(sitemapUrls.length).toBeGreaterThan(0)
    for (const u of sitemapUrls) {
      expect(u.startsWith(`${BASE}/`), u).toBe(true)
    }
    expect(new Set(sitemapUrls).size).toBe(sitemapUrls.length)
  })

  it('対象URL（トップ・分野・実験・問題・用語・記事の一覧と全詳細）がすべて含まれる', () => {
    const set = new Set(sitemapPaths)
    for (const p of expectedPaths) {
      expect(set.has(p), `sitemap に ${p} がない`).toBe(true)
    }
  })

  it('除外対象（/admin, /dev/, /records, /settings）が含まれない', () => {
    for (const p of sitemapPaths) {
      expect(p.startsWith('/admin'), p).toBe(false)
      expect(p.startsWith('/dev/'), p).toBe(false)
      expect(p).not.toBe('/records')
      expect(p).not.toBe('/settings')
    }
  })

  it('コンテンツ定義と一致する（陳腐化検出: 件数が期待どおり）', () => {
    expect(sitemapPaths.length).toBe(expectedPaths.length)
  })
})
