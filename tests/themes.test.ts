import { describe, expect, it } from 'vitest'
import { LABS, labById } from '../src/labs'
import { FIELDS, isFieldId } from '../src/lib/fields'
import { THEMES, THEME_IDS, getTheme, isThemeId } from '../src/lib/themes'

describe('テーマ定義（Issue #21）', () => {
  it('テーマIDは重複せず、8〜10個に収まる', () => {
    expect(new Set(THEME_IDS).size).toBe(THEME_IDS.length)
    expect(THEME_IDS.length).toBeGreaterThanOrEqual(8)
    expect(THEME_IDS.length).toBeLessThanOrEqual(10)
    expect(THEMES.map((t) => t.id).sort()).toEqual([...THEME_IDS].sort())
  })

  it('isThemeId / getTheme は定義どおりに動く', () => {
    expect(isThemeId('digital')).toBe(true)
    expect(isThemeId('society')).toBe(false)
    expect(getTheme('digital')?.name).toBe('デジタル表現')
    expect(getTheme('unknown')).toBeUndefined()
  })

  it('すべての実験に有効なテーマが割り当てられ、全実験をカバーする', () => {
    expect(LABS.length).toBe(72)
    for (const lab of LABS) {
      expect(isThemeId(lab.themeId), `${lab.id} の themeId が不正: ${lab.themeId}`).toBe(true)
    }
    const assigned = new Set(LABS.map((lab) => lab.themeId))
    for (const id of THEME_IDS) {
      expect(assigned.has(id), `テーマ ${id} に実験がない`).toBe(true)
    }
  })

  it('デジタル表現テーマにデジタル系実験が固定されている', () => {
    const digitalLabs = [
      'sampling-size',
      'sampling-rate',
      'quantization',
      'rle',
      'resolution',
      'bit-states',
      'binary-convert',
      'hex-convert',
      'bit-ops',
    ]
    for (const id of digitalLabs) {
      expect(labById(id)?.themeId, `${id} はデジタル表現テーマであること`).toBe('digital')
    }
    expect(LABS.filter((lab) => lab.themeId === 'digital').map((lab) => lab.id).sort()).toEqual(digitalLabs.sort())
  })

  it('テーマを追加しても分野（fieldId）は変わらない（互換維持）', () => {
    // デジタル表現テーマの実験は従来どおりの分野に属したまま
    expect(labById('sampling-size')?.fieldId).toBe('society')
    expect(labById('rle')?.fieldId).toBe('society')
    expect(labById('bit-states')?.fieldId).toBe('network')
    expect(labById('binary-convert')?.fieldId).toBe('network')
    for (const lab of LABS) {
      expect(isFieldId(lab.fieldId)).toBe(true)
    }
    expect(FIELDS.map((f) => f.id)).toEqual(['society', 'network', 'programming', 'data'])
  })
})
