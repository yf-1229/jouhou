/**
 * 系列トークンの逸脱検出（branchead 系列への試行 / 案A）
 *
 * 正本: https://github.com/yf-1229/branchead/blob/main/series/tokens.css
 * 説明: https://github.com/yf-1229/branchead/blob/main/series/DESIGN.md
 * 計画: docs/superpowers/plans/jouhou-branchead-ui.md
 *
 * Cycload の src/styles/designTokens.test.js と同じ方式で、jouhou 側のコピーが
 * 正本からずれたとき・許可していない色が増えたとき・角丸がスケール外になったとき・
 * 文字のコントラストが AA を割ったときに落ちる。値はすべて正本が勝つ。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = (file: string) => readFileSync(`${root}${file}`, 'utf8')

const TOKENS = 'src/styles/tokens.css'

/** シェル（系列に寄せる対象）のスタイル。src/labs, src/figures と範囲外ページは含めない */
const SHELL_SOURCES = [
  'src/styles/tokens.css',
  'src/styles/global.css',
  'src/styles/ui.module.css',
  'src/components/AppLayout.module.css',
  'src/components/TopAppBar.module.css',
  'src/components/FieldCard.module.css',
  'src/components/LabCard.module.css',
  'src/components/StreakCard.module.css',
  'src/components/ReportDialog.module.css',
  'src/pages/HomePage.module.css',
]

/** 系列トークンを参照せず、jouhou の操作色だけで組むファイル */
const ACTION_ONLY_SOURCES = SHELL_SOURCES.filter((file) => file !== TOKENS)

/** `selector { ... }` の中身を波括弧の対応を数えて取り出す */
function blockOf(css: string, selector: string): string {
  const opened = css.indexOf(`${selector} {`)
  if (opened === -1) throw new Error(`selector ${selector} not found`)
  const start = css.indexOf('{', opened) + 1
  let depth = 1
  let end = start
  while (depth > 0 && end < css.length) {
    if (css[end] === '{') depth += 1
    else if (css[end] === '}') depth -= 1
    end += 1
  }
  return css.slice(start, end - 1)
}

function declarations(css: string, selector: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const match of blockOf(css, selector).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    out.set(match[1], match[2].replace(/\s+/g, ' ').trim())
  }
  return out
}

/** var(--x) を宣言済みの値へ畳み込む（入れ子も追う） */
function resolveVar(value: string, vars: Map<string, string>, depth = 0): string {
  const reference = value.trim().match(/^var\((--[a-z0-9-]+)\)$/i)
  if (!reference) return value.trim()
  if (depth > 8) throw new Error(`var() の入れ子が深すぎる: ${value}`)
  const next = vars.get(reference[1])
  if (next === undefined) throw new Error(`未定義のトークンを参照している: ${reference[1]}`)
  return resolveVar(next, vars, depth + 1)
}

/* 正本 series/tokens.css の値（ライト） */
const CANONICAL_LIGHT = new Map([
  ['--bh-canvas', '#f5f5f5'],
  ['--bh-paper', '#ffffff'],
  ['--bh-surface-alt', '#fafafa'],
  ['--bh-ink', '#0a0a0a'],
  ['--bh-ink-soft', '#171717'],
  ['--bh-mid', '#737373'],
  ['--bh-hairline', '#e5e5e5'],
  ['--bh-ember', '#e7000b'],
  [
    '--bh-font-sans',
    '"Geist", "Zen Kaku Gothic New", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", "Yu Gothic UI", Meiryo, system-ui, -apple-system, "Segoe UI", sans-serif',
  ],
  [
    '--bh-font-mono',
    '"Geist Mono", ui-monospace, "SFMono-Regular", "JetBrains Mono", "Cascadia Mono", Menlo, Consolas, monospace',
  ],
  ['--bh-weight-regular', '400'],
  ['--bh-weight-medium', '500'],
  ['--bh-weight-semibold', '600'],
  ['--bh-text-caption', '12px'],
  ['--bh-leading-caption', '1.33'],
  ['--bh-tracking-caption', '0.06em'],
  ['--bh-text-body', '14px'],
  ['--bh-leading-body', '1.43'],
  ['--bh-text-body-lg', '16px'],
  ['--bh-leading-body-lg', '1.5'],
  ['--bh-text-subheading', '18px'],
  ['--bh-leading-subheading', '1.56'],
  ['--bh-text-heading-sm', '24px'],
  ['--bh-leading-heading-sm', '1.33'],
  ['--bh-tracking-heading-sm', '-0.025em'],
  ['--bh-text-heading', '30px'],
  ['--bh-leading-heading', '1.2'],
  ['--bh-tracking-heading', '-0.025em'],
  ['--bh-text-heading-lg', '36px'],
  ['--bh-leading-heading-lg', '1.11'],
  ['--bh-tracking-heading-lg', '-0.025em'],
  ['--bh-text-display', '48px'],
  ['--bh-leading-display', '1.1'],
  ['--bh-tracking-display', '-0.05em'],
  ['--bh-spacing', '4px'],
  ['--bh-spacing-4', '4px'],
  ['--bh-spacing-8', '8px'],
  ['--bh-spacing-12', '12px'],
  ['--bh-spacing-16', '16px'],
  ['--bh-spacing-20', '20px'],
  ['--bh-spacing-24', '24px'],
  ['--bh-spacing-48', '48px'],
  ['--bh-card-padding', '20px'],
  ['--bh-element-gap', '8px'],
  ['--bh-r-sm', '6px'],
  ['--bh-r-nested', '10px'],
  ['--bh-r-pill', '18px'],
  ['--bh-r-card', '24px'],
  [
    '--bh-shadow-card',
    '0 0 0 1px rgba(23, 23, 23, 0.05), 0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
  ],
  [
    '--bh-shadow-pop',
    '0 0 0 1px rgba(23, 23, 23, 0.05), 0 16px 40px -12px rgba(0, 0, 0, 0.18), 0 2px 8px rgba(0, 0, 0, 0.06)',
  ],
  ['--bh-page-max', '1016px'],
])

/* 正本 series/tokens.css の値（ダーク） */
const CANONICAL_DARK = new Map([
  ['--bh-canvas', '#0a0a0a'],
  ['--bh-paper', '#171717'],
  ['--bh-surface-alt', '#1f1f1f'],
  ['--bh-ink', '#fafafa'],
  ['--bh-ink-soft', '#ededed'],
  ['--bh-mid', '#a3a3a3'],
  ['--bh-hairline', 'rgba(255, 255, 255, 0.2)'],
])

describe('系列トークンのコピー', () => {
  it('ライトの --bh-* は正本と一致する', () => {
    const copied = declarations(read(TOKENS), ':root')
    const problems: string[] = []
    for (const [name, value] of copied) {
      if (!name.startsWith('--bh-')) continue
      const expected = CANONICAL_LIGHT.get(name)
      if (expected === undefined) problems.push(`${name} は正本に無いトークン`)
      else if (value !== expected) problems.push(`${name} は ${value}、正本は ${expected}`)
    }
    expect(problems).toEqual([])
    // コピー漏れも検出する（正本の値を落としたまま気づかない事故を防ぐ）
    for (const name of CANONICAL_LIGHT.keys()) expect(copied.has(name), `${name} が無い`).toBe(true)
  })

  it('ダークの --bh-* は両方のブロックで正本と一致する', () => {
    const css = read(TOKENS)
    const problems: string[] = []
    for (const selector of [':root:not([data-theme="light"])', ':root[data-theme="dark"]']) {
      const copied = declarations(css, selector)
      for (const [name, value] of copied) {
        if (!name.startsWith('--bh-')) continue
        const expected = CANONICAL_DARK.get(name)
        if (expected === undefined) problems.push(`${selector} ${name} は正本に無いトークン`)
        else if (value !== expected) problems.push(`${selector} ${name} は ${value}、正本は ${expected}`)
      }
      for (const name of CANONICAL_DARK.keys()) {
        expect(copied.has(name), `${selector} に ${name} が無い`).toBe(true)
      }
    }
    expect(problems).toEqual([])
  })
})

/* 系列で許可した色（正本のトークン値・データ色・jouhou の app 色）。
   新しい色を足すときは、先に正本（データ色なら DESIGN.md「データ色」）を直す。 */
const APPROVED_HEX = new Set([
  // 正本のトークン値（ライト）
  'f5f5f5', 'ffffff', 'fafafa', '0a0a0a', '171717', '737373', 'e5e5e5', 'e7000b',
  // 正本のトークン値（ダーク）
  '1f1f1f', 'ededed', 'a3a3a3',
  // app: 入力欄の外形を 3:1 にする（WCAG SC 1.4.11。ヘアラインは 1.26:1）
  '8a8a8a',
  // app: キャンバス上のミュート文字を AA にする（--bh-mid は 4.35:1）
  '525252',
  // データ色: 状態（塗り）
  '34c759', '30d158', 'ff3b30', 'ff453a', 'ff9500', 'ffb340',
  // データ色: 状態（文字用 ink。4.5:1 以上）
  '157c37', '63e57f', 'd70015', 'ff7a72', '9a5b00', 'ffca7a',
  // データ色: 分野
  'af52de', 'd18df0', '00a2b8', '4cc4d6', '5856d6', '8b89ff', 'd63a8f', 'f277b8',
  // 図解ハイライト（--color-accent）。範囲外の src/figures / src/labs が参照しており、
  // 今回は据え置く（docs/superpowers/plans/jouhou-branchead-ui.md の例外 4）
  '007aff', '0a84ff',
])

/** コメントを空白に潰して行番号を保つ（Cycload のテストと同じ扱い） */
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))

describe('色の逸脱', () => {
  it('シェルは許可リストの hex だけで組む', () => {
    const offenders: string[] = []
    for (const file of SHELL_SOURCES) {
      stripComments(read(file))
        .split('\n')
        .forEach((line, index) => {
          for (const match of line.matchAll(/#([0-9a-fA-F]{3,8})\b/g)) {
            let hex = match[1].toLowerCase()
            if (hex.length === 3) hex = [...hex].map((char) => char + char).join('')
            if (!APPROVED_HEX.has(hex)) offenders.push(`${file}:${index + 1} #${match[1]}`)
          }
        })
    }
    expect(offenders).toEqual([])
  })

  it('シェルは操作色に --color-action を使い、図解用の --color-accent を使わない', () => {
    const offenders = ACTION_ONLY_SOURCES.filter((file) =>
      stripComments(read(file)).includes('var(--color-accent'),
    )
    expect(offenders).toEqual([])
  })
})

describe('角丸', () => {
  it('シェルの角丸は 6 / 10 / 18 / 24px と円形だけ', () => {
    const vars = declarations(read(TOKENS), ':root')
    const allowed = new Set(['6px', '10px', '18px', '24px', '50%'])
    const offenders: string[] = []
    for (const file of SHELL_SOURCES) {
      stripComments(read(file))
        .split('\n')
        .forEach((line, index) => {
          const declared = line.match(/border-radius\s*:\s*([^;]+);/)
          if (!declared) return
          for (const part of declared[1].split(/\s+/)) {
            const resolved = resolveVar(part, vars)
            if (!allowed.has(resolved)) offenders.push(`${file}:${index + 1} ${resolved}`)
          }
        })
    }
    expect(offenders).toEqual([])
  })
})

/* 系列は無彩色なので、文字のコントラストはトークンの値だけで決まる。
   ここが割れると「おしゃれだが読めない」状態になる。 */
function luminance(hex: string): number {
  const channels = hex
    .replace('#', '')
    .match(/../g)!
    .map((pair) => parseInt(pair, 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

const CONTRAST_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['--color-label', '--color-bg'],
  ['--color-label', '--color-card'],
  ['--color-secondary-label', '--color-bg'],
  ['--color-secondary-label', '--color-card'],
  ['--color-action-text', '--color-action'],
  ['--color-success-ink', '--color-card'],
  ['--color-error-ink', '--color-card'],
  ['--color-warning-ink', '--color-card'],
]

describe('文字のコントラスト', () => {
  for (const [mode, selectors] of [
    ['ライト', [':root']],
    ['ダーク', [':root', ':root[data-theme="dark"]']],
  ] as const) {
    it(`${mode}は 4.5:1 以上`, () => {
      const vars = new Map<string, string>()
      for (const selector of selectors) {
        for (const [name, value] of declarations(read(TOKENS), selector)) vars.set(name, value)
      }
      for (const [foreground, background] of CONTRAST_PAIRS) {
        const fg = resolveVar(`var(${foreground})`, vars)
        const bg = resolveVar(`var(${background})`, vars)
        expect(fg, `${foreground} が hex で解決できない`).toMatch(/^#[0-9a-f]{6}$/i)
        expect(bg, `${background} が hex で解決できない`).toMatch(/^#[0-9a-f]{6}$/i)
        const ratio = contrast(fg, bg)
        expect(ratio, `${mode} ${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5)
      }
    })
  }
})
