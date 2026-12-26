import { describe, expect, it } from 'vitest'
import { accuracyView } from '../src/lib/accuracy'

describe('accuracyView（Issue #15）', () => {
  it('3/5 → 60%。「5問中3問正答」の文言つき（分母は total）', () => {
    const v = accuracyView('ネットワーク', { correct: 3, total: 5 })
    expect(v.pct).toBe(60)
    expect(v.widthPct).toBe(60)
    expect(v.valueText).toBe('60%')
    expect(v.ariaLabel).toBe('ネットワークの正答率は60%（5問中3問正答）')
  })

  it('total=0 → データなし。pct は null、バー幅 0、表示は「—」', () => {
    const v = accuracyView('社会', { correct: 0, total: 0 })
    expect(v.pct).toBeNull()
    expect(v.widthPct).toBe(0)
    expect(v.valueText).toBe('—')
    expect(v.ariaLabel).toBe('社会の正答率はデータなし')
  })

  it('2/3 → 67%。表示と aria-label の数値が一致する', () => {
    const v = accuracyView('プログラミング', { correct: 2, total: 3 })
    expect(v.pct).toBe(67)
    expect(v.widthPct).toBe(67)
    expect(v.valueText).toBe('67%')
    expect(v.ariaLabel).toBe('プログラミングの正答率は67%（3問中2問正答）')
    expect(v.ariaLabel).toContain(v.valueText)
  })
})
