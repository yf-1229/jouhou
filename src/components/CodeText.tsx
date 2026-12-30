/**
 * 問題文・解説中のコード記法（Issue #43）を解釈して描画するコンポーネント。
 *
 * 対応する記法（question.md の執筆書式に対応）:
 *   - コードブロック: ``` で囲まれた範囲（開き行に言語指定があってもよい）→ <pre><code>
 *   - インラインコード: `...` → <code>
 *
 * セキュリティ: 生HTML（dangerouslySetInnerHTML）は使わず、すべて React のテキスト
 * ノードとして出すため、記法の中身に HTML があってもエスケープされる。
 * 未閉じのフェンスは CommonMark と同様に「そこから末尾までコードブロック」として
 * 扱い、閉じフェンスの ``` が素のまま画面に残らないようにする。
 * 対応する閉じの無い単一の ` は、そのままリテラルとして表示する（CommonMark と同じ扱い）。
 */
import { Fragment, type ReactNode } from 'react'
import cs from './CodeText.module.css'

export type CodeBlock =
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'text'; text: string }

/** フェンスの開き行（言語指定つきも許す） */
const FENCE_OPEN = /^```(\S*)[^`]*$/

/** ``` フェンスで囲まれたコードブロックと、それ以外のテキストに分割する */
export function splitCodeBlocks(text: string): CodeBlock[] {
  const blocks: CodeBlock[] = []
  let current: string[] = []
  let inCode = false
  let lang = ''
  let code: string[] = []

  const flushText = () => {
    if (current.length > 0) {
      blocks.push({ kind: 'text', text: current.join('\n') })
      current = []
    }
  }
  const flushCode = () => {
    blocks.push({ kind: 'code', lang, code: code.join('\n') })
    code = []
  }

  for (const line of text.split('\n')) {
    const fence = FENCE_OPEN.exec(line.trim())
    if (fence && !inCode) {
      flushText()
      inCode = true
      lang = fence[1] ?? ''
      continue
    }
    if (fence && inCode) {
      flushCode()
      inCode = false
      lang = ''
      continue
    }
    if (inCode) code.push(line)
    else current.push(line)
  }
  /* 未閉じのフェンスは末尾までコードブロックとして扱う */
  if (inCode) flushCode()
  else flushText()
  return blocks
}

/** インラインコード（`...`）を <code> に変換する。閉じの無い ` はリテラルのまま */
export function splitInlineCode(text: string): { inline: boolean; value: string }[] {
  const out: { inline: boolean; value: string }[] = []
  const re = /`([^`\n]+)`/g
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ inline: false, value: text.slice(last, m.index) })
    out.push({ inline: true, value: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ inline: false, value: text.slice(last) })
  return out
}

/** インラインコードだけを解釈する描画（選択肢・一覧の1行など、ブロックを含まない場面用） */
export function InlineCode({ text }: { text: string }) {
  const parts = splitInlineCode(text)
  if (parts.length === 1 && !parts[0].inline) return <>{text}</>
  return (
    <>
      {parts.map((part, i) =>
        part.inline ? (
          <code key={i} className={cs.inlineCode}>
            {part.value}
          </code>
        ) : (
          <Fragment key={i}>{part.value}</Fragment>
        ),
      )}
    </>
  )
}

/**
 * 問題文・解説を丸ごと描画する。
 *
 * - `paragraphs` 未指定（問題文）: コード記法が無ければ従来どおり単一の <p> 一枚で
 *   pre-line 表示する（表示の互換性を保つ）。フェンスがある場合だけ、テキスト部分を
 *   <p>、コード部分を <pre><code> に分けて並べる。
 * - `paragraphs` 指定（解説）: テキスト部分を空行（\n\n）で段落分割し、段落ごとに
 *   <p className={paraClassName}> で描画する（従来の解説パラグラフ分割と同じ結果）。
 */
export function CodeText({
  text,
  className,
  paraClassName,
  paragraphs = false,
}: {
  text: string
  className?: string
  paraClassName?: string
  paragraphs?: boolean
}) {
  const blocks = splitCodeBlocks(text)
  const hasCode = blocks.some((b) => b.kind === 'code')

  /* コード記法を含まない場合は従来どおりの単一要素で返す（記法なし問題の表示を変えない） */
  if (!hasCode && !paragraphs) {
    return (
      <p className={className}>
        <InlineCode text={text} />
      </p>
    )
  }

  const renderText = (t: string, keyPrefix: string): ReactNode => {
    if (paragraphs) {
      return t
        .split(/\n{2,}/)
        .filter((para) => para.trim())
        .map((para, i) => (
          <p key={`${keyPrefix}-${i}`} className={paraClassName ?? className}>
            <InlineCode text={para} />
          </p>
        ))
    }
    const trimmed = t.replace(/^\n+|\n+$/g, '')
    if (!trimmed) return null
    return (
      <p className={className}>
        <InlineCode text={trimmed} />
      </p>
    )
  }

  return (
    <>
      {blocks.map((b, i) =>
        b.kind === 'code' ? (
          <pre key={i} className={cs.codeBlock}>
            <code>{b.code}</code>
          </pre>
        ) : (
          <Fragment key={i}>{renderText(b.text, String(i))}</Fragment>
        ),
      )}
    </>
  )
}
