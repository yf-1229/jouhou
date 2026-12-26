import { describe, expect, it } from 'vitest'
import { LABS, labById } from '../src/labs'
import {
  DEFAULT_LAB_FILTER,
  filterLabs,
  hasLabFilter,
  labsPath,
  labMatchesQuery,
  parseLabFilter,
  queryTerms,
  serializeLabFilter,
  type LabFilter,
} from '../src/lib/labFilter'

const NO_DONE = new Set<string>()

describe('queryTerms（検索語の分割・正規化）', () => {
  it('半角スペース・全角スペース・タブで分割し、小文字化して空を除く', () => {
    expect(queryTerms('圧縮 RLE　ビット\t2進数')).toEqual(['圧縮', 'rle', 'ビット', '2進数'])
    expect(queryTerms('   ')).toEqual([])
    expect(queryTerms('')).toEqual([])
  })
})

describe('labMatchesQuery（部分一致・AND）', () => {
  const rle = labById('rle')!

  it('語がなければ全件に合う', () => {
    expect(labMatchesQuery(rle, [])).toBe(true)
  })

  it('タイトル・概要・takeaway への部分一致', () => {
    expect(labMatchesQuery(rle, queryTerms('圧縮'))).toBe(true)
    expect(labMatchesQuery(rle, queryTerms('短くできる'))).toBe(true)
    expect(labMatchesQuery(rle, queryTerms('暗号'))).toBe(false)
  })

  it('複数語は AND（すべての語がどこかに部分一致）', () => {
    expect(labMatchesQuery(rle, queryTerms('圧縮 短く'))).toBe(true)
    expect(labMatchesQuery(rle, queryTerms('圧縮 暗号'))).toBe(false)
  })

  it('テーマ名・分野名でも検索できる（英字は大文字小文字を区別しない）', () => {
    expect(labMatchesQuery(rle, queryTerms('デジタル表現'))).toBe(true)
    expect(labMatchesQuery(rle, queryTerms('情報社会'))).toBe(true)
    const sql = labById('sql')!
    expect(labMatchesQuery(sql, queryTerms('SQL'))).toBe(true)
    expect(labMatchesQuery(sql, queryTerms('sql 条件'))).toBe(true)
  })
})

describe('filterLabs（分野・テーマ・体験済み/未体験）', () => {
  it('デフォルトでは全件', () => {
    expect(filterLabs(LABS, DEFAULT_LAB_FILTER, NO_DONE)).toHaveLength(LABS.length)
  })

  it('分野フィルタ', () => {
    const f: LabFilter = { ...DEFAULT_LAB_FILTER, field: 'network' }
    const result = filterLabs(LABS, f, NO_DONE)
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((l) => l.fieldId === 'network')).toBe(true)
  })

  it('テーマフィルタ（デジタル表現は9件）', () => {
    const f: LabFilter = { ...DEFAULT_LAB_FILTER, theme: 'digital' }
    const result = filterLabs(LABS, f, NO_DONE).map((l) => l.id).sort()
    expect(result).toEqual(
      [
        'sampling-size',
        'sampling-rate',
        'quantization',
        'rle',
        'resolution',
        'bit-states',
        'binary-convert',
        'hex-convert',
        'bit-ops',
      ].sort(),
    )
  })

  it('体験済み（done）/ 未体験（undone）フィルタ', () => {
    const doneIds = new Set(['rle', 'caesar'])
    const done: LabFilter = { ...DEFAULT_LAB_FILTER, status: 'done' }
    expect(filterLabs(LABS, done, doneIds).map((l) => l.id).sort()).toEqual(['caesar', 'rle'])
    const undone: LabFilter = { ...DEFAULT_LAB_FILTER, status: 'undone' }
    const undoneResult = filterLabs(LABS, undone, doneIds)
    expect(undoneResult).toHaveLength(LABS.length - 2)
    expect(undoneResult.every((l) => !doneIds.has(l.id))).toBe(true)
  })

  it('検索語と他フィルタの組み合わせ（すべて満たすものだけ）', () => {
    const f: LabFilter = { q: '圧縮', field: 'society', theme: 'digital', status: 'undone' }
    const result = filterLabs(LABS, f, new Set(['rle']))
    expect(result).toEqual([])
    const f2: LabFilter = { ...DEFAULT_LAB_FILTER, q: '圧縮', theme: 'digital' }
    expect(filterLabs(LABS, f2, new Set(['rle'])).map((l) => l.id)).toEqual(['rle'])
  })
})

describe('parseLabFilter（URLクエリの解析・ホワイトリスト検証）', () => {
  it('空ならデフォルト', () => {
    expect(parseLabFilter(new URLSearchParams())).toEqual(DEFAULT_LAB_FILTER)
    expect(parseLabFilter('')).toEqual(DEFAULT_LAB_FILTER)
  })

  it('正しい値をそのまま受け取る（生文字列からも解析できる）', () => {
    expect(parseLabFilter('q=%E5%9C%A7%E7%B8%AE&field=society&theme=digital&status=done')).toEqual({
      q: '圧縮',
      field: 'society',
      theme: 'digital',
      status: 'done',
    })
    expect(parseLabFilter(new URLSearchParams({ q: 'ビット', field: 'network', theme: 'security', status: 'undone' }))).toEqual({
      q: 'ビット',
      field: 'network',
      theme: 'security',
      status: 'undone',
    })
  })

  it('不正な field / theme / status は all にフォールバック（q はそのまま）', () => {
    const f = parseLabFilter('q=%3Cscript%3E&field=hack&theme=digital-x&status=done-x')
    expect(f).toEqual({ q: '<script>', field: 'all', theme: 'all', status: 'all' })
  })

  it('q は長さ上限（100文字）を超えた分が切り捨てられる', () => {
    const long = 'あ'.repeat(150)
    const f = parseLabFilter(new URLSearchParams({ q: long }))
    expect(f.q).toBe('あ'.repeat(100))
    expect(f.q).toHaveLength(100)
    // 100文字ちょうどはそのまま
    expect(parseLabFilter(new URLSearchParams({ q: 'あ'.repeat(100) })).q).toHaveLength(100)
  })
})

describe('serializeLabFilter / hasLabFilter / labsPath', () => {
  it('デフォルト値（空文字 / all）は省略し、条件がなければ空文字列', () => {
    expect(serializeLabFilter(DEFAULT_LAB_FILTER)).toBe('')
    expect(serializeLabFilter({ ...DEFAULT_LAB_FILTER, theme: 'digital' })).toBe('?theme=digital')
    expect(serializeLabFilter({ ...DEFAULT_LAB_FILTER, q: ' 圧縮 ', status: 'undone' })).toBe(
      `?q=${encodeURIComponent('圧縮')}&status=undone`,
    )
  })

  it('直列化→解析で元のフィルタに戻る（ラウンドトリップ）', () => {
    const f: LabFilter = { q: '圧縮 ビット', field: 'network', theme: 'digital', status: 'done' }
    expect(parseLabFilter(serializeLabFilter(f).replace(/^\?/, ''))).toEqual(f)
  })

  it('hasLabFilter は条件の有無を判定する', () => {
    expect(hasLabFilter(DEFAULT_LAB_FILTER)).toBe(false)
    expect(hasLabFilter({ ...DEFAULT_LAB_FILTER, q: '  ' })).toBe(false)
    expect(hasLabFilter({ ...DEFAULT_LAB_FILTER, status: 'done' })).toBe(true)
  })

  it('labsPath は条件つきのパスを返す', () => {
    expect(labsPath(DEFAULT_LAB_FILTER)).toBe('/labs')
    expect(labsPath({ ...DEFAULT_LAB_FILTER, theme: 'digital' })).toBe('/labs?theme=digital')
  })
})
