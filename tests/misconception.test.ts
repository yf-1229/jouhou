import { describe, expect, it } from 'vitest'
import { parseQuestions, renderQuestionsTs } from '../src/content/questionsFromMd'
import { questions } from '../src/content/questions'
import { MISCONCEPTION_TAGS, misconceptionTagById } from '../src/content/misconceptionTags'
import {
  MISCONCEPTION_MIN_COUNT,
  MISCONCEPTION_TOP_N,
  countTaggedWrongAttempts,
  diagnoseMisconceptions,
} from '../src/lib/misconception'
import { LABS } from '../src/labs'
import type { Question } from '../src/content/schema'
import type { Attempt } from '../src/lib/store'

/* ---------- テスト用の最小 question.md ブロック ---------- */

const mdBlock = (extra: string, answer = '1'): string => `
### q-test-1

- 分野: network
- 難易度: 1
- テーマ: テスト用テーマ

**問題文**

テスト用の問題文です。

**選択肢**

1. 選択肢A
2. 選択肢B
3. 選択肢C
4. 選択肢D

**正解**: ${answer}

${extra}

**解説**

テスト用の解説です。十分な長さがあります。
`

const TAG_SECTION = `**誤答タグ**

1. binary-weight
2. -
3.
4. unit-confusion`

/* ---------- parser: 誤答タグセクション（Issue #12） ---------- */

describe('parseQuestions: 誤答タグセクション', () => {
  it('タグ有り: 選択肢番号順にタグID / null（`-`・空欄）へ変換される', () => {
    const [q] = parseQuestions(mdBlock(TAG_SECTION, '2'))
    expect(q.choiceTags).toEqual(['binary-weight', null, null, 'unit-confusion'])
  })

  it('タグ無し: choiceTags は undefined（従来どおり）', () => {
    const [q] = parseQuestions(mdBlock(''))
    expect(q.choiceTags).toBeUndefined()
  })

  it('レンダリング: タグ有り問題は choiceTags 行を出力し、タグ無し問題は出力しない', () => {
    const [tagged] = parseQuestions(mdBlock(TAG_SECTION, '2'))
    const [plain] = parseQuestions(mdBlock(''))
    expect(renderQuestionsTs([tagged])).toContain(
      `choiceTags: ['binary-weight', null, null, 'unit-confusion'],`,
    )
    expect(renderQuestionsTs([plain])).not.toContain('choiceTags')
  })

  it('不正: 4行未満（3行）はビルド時エラー', () => {
    const bad = `**誤答タグ**

1. binary-weight
2. -
3. -`
    expect(() => parseQuestions(mdBlock(bad))).toThrow(/誤答タグは選択肢番号順に 1〜4 の4行が必要/)
  })

  it('不正: 番号が飛ぶ（1,2,3,5）はビルド時エラー', () => {
    const bad = `**誤答タグ**

1. binary-weight
2. -
3. -
5. unit-confusion`
    expect(() => parseQuestions(mdBlock(bad))).toThrow(/1〜4 の4行が必要/)
  })

  it('不正: 番号なしの行が混ざるとビルド時エラー', () => {
    const bad = `**誤答タグ**

1. binary-weight
タグID
2. -
3. -
4. -`
    expect(() => parseQuestions(mdBlock(bad))).toThrow(/誤答タグの行が不正/)
  })

  it('不正: kebab-case でないタグIDはビルド時エラー', () => {
    const bad = `**誤答タグ**

1. BadTag
2. -
3. -
4. -`
    expect(() => parseQuestions(mdBlock(bad))).toThrow(/kebab-case/)
  })

  it('不正: マスタに無いタグIDはビルド時エラー', () => {
    const bad = `**誤答タグ**

1. no-such-tag
2. -
3. -
4. -`
    expect(() => parseQuestions(mdBlock(bad))).toThrow(/未知の誤答タグID/)
  })

  it('不正: 正解の選択肢にタグがあるとビルド時エラー', () => {
    const bad = `**誤答タグ**

1. binary-weight
2. -
3. -
4. -`
    expect(() => parseQuestions(mdBlock(bad, '1'))).toThrow(/正解の選択肢には誤答タグを付けられません/)
  })
})

/* ---------- タグ語彙マスタの整合性 ---------- */

describe('misconceptionTags: 語彙マスタの整合性', () => {
  it('20〜40語で、ID は kebab-case かつ重複なし', () => {
    expect(MISCONCEPTION_TAGS.length).toBeGreaterThanOrEqual(20)
    expect(MISCONCEPTION_TAGS.length).toBeLessThanOrEqual(40)
    const ids = MISCONCEPTION_TAGS.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('全タグの label / description があり、labIds はすべて実在する実験ID', () => {
    const labIds = new Set(LABS.map((l) => l.id))
    for (const t of MISCONCEPTION_TAGS) {
      expect(t.label.length, t.id).toBeGreaterThan(0)
      expect(t.description.length, t.id).toBeGreaterThan(0)
      expect(t.labIds.length, t.id).toBeGreaterThan(0)
      for (const id of t.labIds) {
        expect(labIds.has(id), `${t.id} の labIds ${id} は LABS に存在しない`).toBe(true)
      }
    }
  })

  it('misconceptionTagById: 既知IDは返り、未知IDは undefined', () => {
    expect(misconceptionTagById('binary-weight')?.label).toBeTruthy()
    expect(misconceptionTagById('no-such-tag')).toBeUndefined()
  })

  it('実問題データ: choiceTags は長さ4・正解は null・タグはマスタに実在する', () => {
    const tagIds = new Set(MISCONCEPTION_TAGS.map((t) => t.id))
    let tagged = 0
    for (const q of questions) {
      if (!q.choiceTags) continue
      tagged++
      expect(q.choiceTags, q.id).toHaveLength(4)
      expect(q.choiceTags![q.answerIndex], q.id).toBeNull()
      for (const t of q.choiceTags!) {
        if (t != null) expect(tagIds.has(t), `${q.id} のタグ ${t}`).toBe(true)
      }
    }
    /* 見本タグ付け（network 分野の数問）が実際に存在すること */
    expect(tagged).toBeGreaterThanOrEqual(3)
    expect(questions.find((q) => q.id === 'q-net-3')?.choiceTags?.[0]).toBe('binary-weight')
  })
})

/* ---------- 実問題データの網羅性（全72問） ---------- */

describe('実問題データ: 全72問の誤答選択肢すべてにタグがあることの網羅テスト', () => {
  it('全72問で choiceTags があり、誤答選択肢はすべて非 null タグ・正解選択肢は null・全タグがマスタに実在する', () => {
    const tagIds = new Set(MISCONCEPTION_TAGS.map((t) => t.id))
    expect(questions).toHaveLength(72)
    let wrongChoices = 0
    for (const q of questions) {
      expect(q.choiceTags, `${q.id} に choiceTags がない`).toBeDefined()
      expect(q.choiceTags, q.id).toHaveLength(4)
      for (let i = 0; i < 4; i++) {
        const tag = q.choiceTags![i]
        if (i === q.answerIndex) {
          expect(tag, `${q.id} の正解選択肢 ${i + 1} にタグが付いている`).toBeNull()
        } else {
          expect(tag, `${q.id} の誤答選択肢 ${i + 1} にタグがない`).not.toBeNull()
          expect(tagIds.has(tag!), `${q.id} のタグ ${tag} が語彙マスタに存在しない`).toBe(true)
          wrongChoices++
        }
      }
    }
    /* 誤答選択肢は1問あたり3つ → 全72問で計216箇所 */
    expect(wrongChoices).toBe(72 * 3)
  })
})

/* ---------- diagnoseMisconceptions ---------- */

const q = (id: string, choiceTags?: (string | null)[]): Question => ({
  id,
  fieldId: 'network',
  difficulty: 1,
  text: 'text',
  choices: ['a', 'b', 'c', 'd'],
  answerIndex: 0,
  explanation: 'explanation',
  choiceTags,
})

const att = (questionId: string, correct: boolean, choice?: number): Attempt => ({
  questionId,
  correct,
  at: '2026-12-27T00:00:00.000Z',
  ...(choice != null ? { choice } : {}),
})

describe('diagnoseMisconceptions', () => {
  const qs = [
    q('q-1', ['binary-weight', null, 'unit-confusion', null]),
    q('q-2', [null, null, null, 'nyquist-boundary']),
    q('q-3'), // タグ無し問題
  ]

  it('同一タグ2回以上でパターンになり、件数降順で返る（閾値境界: 1回は出ない）', () => {
    const attempts = [
      att('q-1', false, 0), // binary-weight 1回目
      att('q-2', false, 3), // nyquist-boundary 1回目
      att('q-1', false, 0), // binary-weight 2回目 → パターン
    ]
    const patterns = diagnoseMisconceptions(attempts, qs)
    expect(patterns).toHaveLength(1)
    expect(patterns[0].tagId).toBe('binary-weight')
    expect(patterns[0].count).toBe(2)
    expect(patterns[0].labIds).toEqual(['binary-convert'])
    expect(patterns[0].label).toBe(misconceptionTagById('binary-weight')!.label)
    expect(MISCONCEPTION_MIN_COUNT).toBe(2)
  })

  it('Top3: 4タグ以上あっても件数降順の上位3件のみ（同数はタグID昇順で決定論的）', () => {
    const qs4 = [
      q('q-1', ['unit-confusion', null, null, null]),
      q('q-2', [null, 'binary-weight', null, null]),
      q('q-3', [null, null, 'nyquist-boundary', null]),
      q('q-4', [null, null, null, 'bit-count-power']),
    ]
    const attempts = [
      att('q-1', false, 0),
      att('q-1', false, 0), // unit-confusion x2
      att('q-2', false, 1),
      att('q-2', false, 1), // binary-weight x2
      att('q-3', false, 2),
      att('q-3', false, 2), // nyquist-boundary x2
      att('q-4', false, 3),
      att('q-4', false, 3), // bit-count-power x2
      att('q-1', false, 0), // unit-confusion x3
    ]
    const patterns = diagnoseMisconceptions(attempts, qs4)
    expect(patterns.map((p) => p.tagId)).toEqual(['unit-confusion', 'binary-weight', 'bit-count-power'])
    expect(patterns.map((p) => p.count)).toEqual([3, 2, 2]) // 同数2はタグID昇順
    expect(MISCONCEPTION_TOP_N).toBe(3)
  })

  it('choice の無い旧記録・正解の記録は集計対象外', () => {
    const attempts = [
      att('q-1', false), // choice 無し → 対象外
      att('q-1', true, 0), // 正解 → 対象外
      att('q-1', false, 2), // unit-confusion 1回
    ]
    expect(diagnoseMisconceptions(attempts, qs)).toEqual([])
    expect(countTaggedWrongAttempts(attempts, qs)).toBe(1)
  })

  it('未知の questionId・タグ無し問題・null タグ・未知タグIDはすべて無視する', () => {
    const qsUnknown = [...qs, q('q-4', ['no-such-tag', null, null, null])]
    const attempts = [
      att('q-unknown', false, 0), // 未知 questionId
      att('q-3', false, 1), // choiceTags 自体が無い
      att('q-1', false, 1), // null タグ
      att('q-4', false, 0), // 未知タグID
      att('q-1', false, 0),
      att('q-1', false, 0),
    ]
    const patterns = diagnoseMisconceptions(attempts, qsUnknown)
    expect(patterns).toHaveLength(1)
    expect(patterns[0].tagId).toBe('binary-weight')
    expect(countTaggedWrongAttempts(attempts, qsUnknown)).toBe(2)
  })

  it('opts: minCount / top を上書きできる', () => {
    const attempts = [att('q-1', false, 0), att('q-2', false, 3)]
    expect(diagnoseMisconceptions(attempts, qs, { minCount: 1 })).toHaveLength(2)
    expect(diagnoseMisconceptions(attempts, qs, { minCount: 1, top: 1 })[0].tagId).toBe('binary-weight')
    expect(diagnoseMisconceptions(attempts, qs, { top: 0 })).toEqual([])
  })

  it('実データ結合: q-net-3 の誤答選択肢0を2回選ぶと binary-weight が2回で検出される', () => {
    const real = questions.find((x) => x.id === 'q-net-3')!
    expect(real.choiceTags?.[0]).toBe('binary-weight')
    const attempts = [att('q-net-3', false, 0), att('q-net-3', false, 0), att('q-net-3', true, 1)]
    const patterns = diagnoseMisconceptions(attempts, questions)
    expect(patterns).toHaveLength(1)
    expect(patterns[0]).toMatchObject({ tagId: 'binary-weight', count: 2, labIds: ['binary-convert'] })
  })
})
