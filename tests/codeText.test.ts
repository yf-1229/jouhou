/**
 * Issue #43: 問題文・解説のコード記法（コードブロック ``` とインラインコード `...`）が
 * 素のまま表示されないことの回帰テスト。
 */
import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { CodeText, InlineCode, splitCodeBlocks, splitInlineCode } from '../src/components/CodeText'
import { questions } from '../src/content/questions'
import { StoreProvider } from '../src/lib/store'

const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el)

describe('splitCodeBlocks（コードブロックの分割）', () => {
  it('言語指定なしのフェンスをコードブロックとして分離する', () => {
    const blocks = splitCodeBlocks('前文\n\n```\ntotal = 0\n    total = total + i\n```\n\n後文')
    expect(blocks).toEqual([
      { kind: 'text', text: '前文\n' },
      { kind: 'code', lang: '', code: 'total = 0\n    total = total + i' },
      { kind: 'text', text: '\n後文' },
    ])
  })

  it('言語指定つきのフェンスは lang に保持する', () => {
    const blocks = splitCodeBlocks('```python\nprint(1)\n```')
    expect(blocks).toEqual([{ kind: 'code', lang: 'python', code: 'print(1)' }])
  })

  it('未閉じのフェンスは末尾までコードブロックとして扱う', () => {
    const blocks = splitCodeBlocks('前文\n```\na\nb')
    expect(blocks).toEqual([
      { kind: 'text', text: '前文' },
      { kind: 'code', lang: '', code: 'a\nb' },
    ])
  })

  it('フェンスが無ければテキスト1块だけを返す', () => {
    expect(splitCodeBlocks('ふつうの問題文\n2行目')).toEqual([
      { kind: 'text', text: 'ふつうの問題文\n2行目' },
    ])
  })
})

describe('splitInlineCode（インラインコードの分割）', () => {
  it('`...` をインラインコードとして分離する', () => {
    expect(splitInlineCode('`i` が `1, 2, 3` と変化する')).toEqual([
      { inline: true, value: 'i' },
      { inline: false, value: ' が ' },
      { inline: true, value: '1, 2, 3' },
      { inline: false, value: ' と変化する' },
    ])
  })

  it('閉じの無い ` はリテラルとして残す', () => {
    expect(splitInlineCode('a ` b')).toEqual([{ inline: false, value: 'a ` b' }])
  })
})

describe('CodeText の描画（Issue #43）', () => {
  it('コードブロックは <pre><code> で描画され、フェンス記法は残らない', () => {
    const html = render(
      createElement(CodeText, {
        text: '次のプログラムを読む。\n\n```\ni を 1 から 3 まで 1 ずつ増やしながら繰り返す:\n    表示する(i)\n```',
        className: 'text',
      }),
    )
    expect(html).toContain('<pre')
    expect(html).toContain('<code>')
    expect(html).toContain('表示する(i)')
    // インデント（行頭スペース）が保持される
    expect(html).toContain('    表示する(i)')
    // バッククォート記法自体は表示されない
    expect(html).not.toContain('```')
    expect(html).not.toContain('`')
  })

  it('インラインコードは <code> で描画され、バッククォートは残らない', () => {
    const html = render(createElement(InlineCode, { text: '`表示する(i)` が3回実行される' }))
    expect(html).toContain('<code')
    expect(html).toContain('表示する(i)')
    expect(html).not.toContain('`')
  })

  it('コード記法の中身の HTML はエスケープされる（生HTML注入にならない）', () => {
    const html = render(
      createElement(CodeText, { text: '```\n<script>alert(1)</script>\n```', className: 'text' }),
    )
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    const inline = render(createElement(InlineCode, { text: '`<img onerror=x>`' }))
    expect(inline).not.toContain('<img')
    expect(inline).toContain('&lt;img')
  })

  it('コード記法を含まない問題文は従来どおり単一の <p> で描画が変わらない', () => {
    const text = 'ふつうの問題文です。\n2行目もそのまま。'
    const html = render(createElement(CodeText, { text, className: 'text' }))
    expect(html).toBe(render(createElement('p', { className: 'text' }, text)))
  })

  it('コード記法を含まない解説は従来の段落分割と同じ描画になる', () => {
    const explanation = '1段落目。\n\n2段落目。\n\n3段落目。'
    const legacy = render(
      createElement(
        Fragment,
        null,
        ...explanation
          .split(/\n{2,}/)
          .filter((para) => para.trim())
          .map((para, i) => createElement('p', { key: i, className: 'expPara' }, para)),
      ),
    )
    const html = render(createElement(CodeText, { text: explanation, paragraphs: true, paraClassName: 'expPara' }))
    expect(html).toBe(legacy)
  })
})

describe('問題データ全体の走査（Issue #43）', () => {
  it('全82問の問題文・選択肢・解説でコード記法が素のまま残らない', () => {
    const offenders: string[] = []
    for (const q of questions) {
      const rendered = [
        render(createElement(CodeText, { text: q.text, className: 'text' })),
        render(createElement(CodeText, { text: q.explanation, paragraphs: true, paraClassName: 'expPara' })),
        ...q.choices.map((c) => render(createElement('span', null, createElement(InlineCode, { text: c })))),
      ].join('\n')
      if (rendered.includes('```') || rendered.includes('`')) {
        offenders.push(q.id)
      }
    }
    expect(offenders).toEqual([])
  })

  it('コード記法を含む問題ではコードブロック/インラインコードとして描画される', () => {
    const withFence = questions.filter((q) => q.text.includes('```'))
    expect(withFence.map((q) => q.id).sort()).toEqual(['q-pro-3', 'q-pro-5'])
    for (const q of withFence) {
      const html = render(createElement(CodeText, { text: q.text, className: 'text' }))
      expect(html, q.id).toContain('<pre')
      expect(html, q.id).not.toContain('```')
    }
    const withInline = questions.filter((q) =>
      [q.text, q.explanation, ...q.choices].some((s) => /`[^`]+`/.test(s)),
    )
    expect(withInline.length).toBeGreaterThanOrEqual(5)
    for (const q of withInline) {
      const html = [
        render(createElement(CodeText, { text: q.text, className: 'text' })),
        render(createElement(CodeText, { text: q.explanation, paragraphs: true, paraClassName: 'expPara' })),
        ...q.choices.map((c) => render(createElement(InlineCode, { text: c }))),
      ].join('\n')
      expect(html.includes('`'), q.id).toBe(false)
    }
  })
})

describe('ページとしての描画（Issue #43）', () => {
  const renderAt = (path: string) =>
    render(
      createElement(
        StoreProvider,
        null,
        createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
      ),
    )

  it('/quiz/q-pro-5 の問題文はコードブロックとして描画され、記法が残らない', () => {
    const html = renderAt('/quiz/q-pro-5')
    expect(html).toContain('<pre')
    expect(html).toContain('表示する(i)')
    expect(html).not.toContain('```')
  })

  it('/quiz/q-pro-4 の選択肢はインラインコードとして描画される', () => {
    const html = renderAt('/quiz/q-pro-4')
    expect(html).toContain('<code')
    expect(html).not.toContain('`')
  })

  it('コード記法を含まない問題（q-soc-01 など）の描画は変わらない', () => {
    const q = questions.find((x) => !x.text.includes('`') && !x.explanation.includes('`'))!
    const html = renderAt(`/quiz/${q.id}`)
    expect(html).not.toContain('<pre')
    expect(html).not.toContain('`')
    expect(html).toContain(q.text.split('\n')[0])
  })
})
