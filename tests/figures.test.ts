import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import QuestionFigure, { QUESTION_FIGURE_IDS } from '../src/figures'
import { THREE_FIGURE_IDS } from '../src/figures/figure3d'

/**
 * 全72本の図解をSSRで描画するスモークテスト。
 * - 参照エラーやフック順序の破壊を早期に検出する
 * - SVG内にHTML（div/table/button/p/span/Calc）が入っていないことを確認する
 */
describe('question figures', () => {
  it('全72本がSSRで例外なく描画される', () => {
    expect(QUESTION_FIGURE_IDS.length).toBe(72)
    for (const id of QUESTION_FIGURE_IDS) {
      const html = renderToStaticMarkup(createElement(QuestionFigure, { id }))
      expect(html.length, `${id} が空`).toBeGreaterThan(0)
      expect(html, `${id} に図解タイトルがない`).toContain('<h3')
    }
  })

  it('SVGの中にHTML要素を置いていない', () => {
    for (const id of QUESTION_FIGURE_IDS) {
      const html = renderToStaticMarkup(createElement(QuestionFigure, { id }))
      const svgs = html.match(/<svg\b[\s\S]*?<\/svg>/g) ?? []
      for (const svg of svgs) {
        expect(svg, `${id} のSVG内にHTMLがある`).not.toMatch(/<(div|table|button|p|span|Calc)\b/)
      }
    }
  })

  it('3Dアニメ図解は対応する問題の図解だけに紐付いている', () => {
    const figIds = new Set<string>(QUESTION_FIGURE_IDS)
    for (const id of THREE_FIGURE_IDS) {
      expect(figIds.has(id), `3D図解 ${id} に対応する問題がない`).toBe(true)
    }
  })

  it('3D対応の問題には「図解／3D」の切り替えが付く', () => {
    for (const id of THREE_FIGURE_IDS) {
      const html = renderToStaticMarkup(createElement(QuestionFigure, { id }))
      expect(html, `${id} に3D切り替えがない`).toContain('role="radiogroup"')
      expect(html, `${id} に3Dタブがない`).toContain('3Dアニメ')
    }
  })
})
