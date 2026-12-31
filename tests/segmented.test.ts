import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Segmented, segmentedNextValue } from '../src/components/Segmented'

const options = [{ value: 'a' }, { value: 'b' }, { value: 'c' }] as const

describe('segmentedNextValue（APG radio pattern の矢印キー移動）', () => {
  it('ArrowRight/ArrowDown で次へ進み、末尾では先頭に巡回する', () => {
    expect(segmentedNextValue(options, 'a', 'ArrowRight')).toBe('b')
    expect(segmentedNextValue(options, 'b', 'ArrowRight')).toBe('c')
    expect(segmentedNextValue(options, 'c', 'ArrowRight')).toBe('a')
    expect(segmentedNextValue(options, 'a', 'ArrowDown')).toBe('b')
    expect(segmentedNextValue(options, 'c', 'ArrowDown')).toBe('a')
  })

  it('ArrowLeft/ArrowUp で前へ戻り、先頭では末尾に巡回する', () => {
    expect(segmentedNextValue(options, 'b', 'ArrowLeft')).toBe('a')
    expect(segmentedNextValue(options, 'a', 'ArrowLeft')).toBe('c')
    expect(segmentedNextValue(options, 'b', 'ArrowUp')).toBe('a')
    expect(segmentedNextValue(options, 'a', 'ArrowUp')).toBe('c')
  })

  it('Home で先頭、End で末尾に移動する', () => {
    expect(segmentedNextValue(options, 'b', 'Home')).toBe('a')
    expect(segmentedNextValue(options, 'b', 'End')).toBe('c')
  })

  it('対象外のキーは null を返す（Tab など既定の動作を壊さない）', () => {
    expect(segmentedNextValue(options, 'a', 'Tab')).toBeNull()
    expect(segmentedNextValue(options, 'a', 'Enter')).toBeNull()
    expect(segmentedNextValue(options, 'a', ' ')).toBeNull()
  })

  it('選択肢が1つなら巡回しても同じ値のまま', () => {
    const single = [{ value: 'only' }] as const
    expect(segmentedNextValue(single, 'only', 'ArrowRight')).toBe('only')
    expect(segmentedNextValue(single, 'only', 'ArrowLeft')).toBe('only')
  })

  it('現在値が選択肢に無い場合は先頭基準で移動する', () => {
    expect(segmentedNextValue(options, 'zzz' as 'a', 'ArrowRight')).toBe('b')
    expect(segmentedNextValue(options, 'zzz' as 'a', 'ArrowLeft')).toBe('c')
  })

  it('空の選択肢では null', () => {
    expect(segmentedNextValue([], 'a', 'ArrowRight')).toBeNull()
  })
})

describe('Segmented のマークアップ（既存の role/aria を維持）', () => {
  it('radiogroup と radio ボタン・aria-checked が従来どおり出力される', () => {
    const html = renderToStaticMarkup(
      createElement(Segmented, {
        label: 'モード',
        value: 'b' as const,
        options: [
          { value: 'a' as const, label: 'A' },
          { value: 'b' as const, label: 'B' },
          { value: 'c' as const, label: 'C' },
        ],
        onChange: () => {},
      }),
    )
    expect(html).toContain('role="radiogroup"')
    expect(html).toContain('aria-label="モード"')
    expect((html.match(/role="radio"/g) ?? []).length).toBe(3)
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('aria-checked="false"')
  })
})
