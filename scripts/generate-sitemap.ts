/**
 * public/sitemap.xml の生成スクリプト。
 *   npm run sitemap:build
 *
 * 対象URLはコンテンツ定義（src/content, src/labs）から組み立てる。
 *   /, /fields, /fields/:fieldId, /labs, /labs/:labId（全件）,
 *   /quiz, /quiz/:id（全件）, /terms, /terms/:termId（全件）,
 *   /articles, /articles/:slug（全件）, /privacy
 * /admin・/dev/*・/records・/settings は含めない。
 *
 * 手書きの陳腐化を防ぐため、生成結果をコミットし、tests/seo.test.ts で
 * 公開すべきURLがすべて入っていることを検証する。
 * 出力は決定的（並び順固定・lastmod なし）なので再実行しても差分が出ない。
 *
 * ビルド（npm run build）には組み込んでいない。生成物をコミットして配信する
 * 方針のため、Pages のビルド手順を変える必要がない。
 */
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIELD_IDS } from '../src/lib/fields'
import { LABS } from '../src/labs/index'
import { questions } from '../src/content/questions'
import { terms } from '../src/content/terms'
import { articles } from '../src/content/articles'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outPath = resolve(root, 'public/sitemap.xml')

const BASE = 'https://jouhou.branchead.com'

const paths: string[] = [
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

const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  paths.map((p) => `  <url><loc>${BASE}${p === '/' ? '/' : p}</loc></url>`).join('\n') +
  `\n</urlset>\n`

writeFileSync(outPath, xml)
console.log(`public/sitemap.xml を生成しました（${paths.length}件のURL）`)
