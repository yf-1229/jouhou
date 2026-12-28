// ビルド成果物（dist/）の体裁チェック。
// Cloudflare Pages の「Build output directory」が誤ってルート（/・.・public）に
// 設定されると、ソースツリーがそのまま配信されて
//   - /src/main.tsx が生ソース + application/octet-stream で配信され
//     「Failed to load module script」になる
//   - ルート直下に manifest.json が無いため SPA フォールバックの HTML が
//    返り「Manifest: Line: 1, column: 1, Syntax error」になる
// という本番障害を、デプロイ前にローカルで検出するためのスクリプト。
// 使い方: npm run build のあとに npm run check:dist
// （npm test には組み込まない。CI ではテストがビルド前に走り dist が無い/古いため）
// ※ このスクリプトは Cloudflare Pages 用（base=/。script src が /assets/*.js）の dist を
//    対象とします。GitHub Pages 用のサブパスビルド（PAGES_BASE_PATH=/jouhou/）では
//    script src が /jouhou/assets/*.js になるため誤検出するので、使わないでください。
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

const errors = []

function fail(message) {
  errors.push(message)
}

if (!existsSync(dist)) {
  console.error(`FAIL: ${dist} が存在しません。先に npm run build を実行してください。`)
  process.exit(1)
}

// 1. dist/index.html はビルド済みの /assets/*.js を参照し、生ソースを指していないこと
const indexPath = join(dist, 'index.html')
if (!existsSync(indexPath)) {
  fail('dist/index.html が存在しません')
} else {
  const html = readFileSync(indexPath, 'utf8')
  if (/src\s*=\s*["']\/src\/main\.tsx["']/.test(html)) {
    fail('dist/index.html が生ソース /src/main.tsx を参照しています（ビルド前の index.html が配信されている可能性があります）')
  }
  const scripts = [...html.matchAll(/<script[^>]+src\s*=\s*["']([^"']+)["']/g)].map((m) => m[1])
  if (scripts.length === 0) {
    fail('dist/index.html に script タグがありません')
  }
  for (const src of scripts) {
    if (!/^\/assets\/.+\.js$/.test(src)) {
      fail(`dist/index.html の script src "${src}" が /assets/*.js ではありません`)
    } else if (!existsSync(join(dist, src))) {
      fail(`dist/index.html が参照する ${src} が dist 内に存在しません`)
    }
  }
}

// 2. dist/manifest.json がパースでき、参照アイコンが存在すること
const manifestPath = join(dist, 'manifest.json')
if (!existsSync(manifestPath)) {
  fail('dist/manifest.json が存在しません（public/manifest.json がコピーされていません）')
} else {
  let manifest
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch (error) {
    fail(`dist/manifest.json が JSON としてパースできません: ${error.message}`)
  }
  if (manifest) {
    for (const icon of manifest.icons ?? []) {
      const iconPath = join(dist, String(icon.src).replace(/^\.\//, '').replace(/^\//, ''))
      if (!existsSync(iconPath)) {
        fail(`dist/manifest.json のアイコン ${icon.src} が dist 内に存在しません`)
      }
    }
  }
}

// 3. Cloudflare Pages 用の設定ファイルが dist 直下にあること
for (const file of ['_headers', '_redirects', '_routes.json']) {
  if (!existsSync(join(dist, file))) {
    fail(`dist/${file} が存在しません（public/ からコピーされていません）`)
  }
}

if (errors.length > 0) {
  console.error('FAIL: dist/ の検証に失敗しました:')
  for (const error of errors) {
    console.error(`  - ${error}`)
  }
  process.exit(1)
}

console.log('OK: dist/ の検証に合格しました（index.html は /assets/*.js を参照、manifest.json はパース可能でアイコン存在、_headers/_redirects/_routes.json が存在）')
