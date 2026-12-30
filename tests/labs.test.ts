import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LABS, labById, labsByField, pickTodaysLab } from '../src/labs'
import { LAB_COMPONENTS } from '../src/labs/components'
import {
  ANALYSIS_STEPS,
  attackNameFor,
  binarySearchTrace,
  bitOp,
  bitsToValue,
  caesarShift,
  causationClaimOk,
  changeFromPrevious,
  checksum,
  classIndexOf,
  comparisonCounts,
  contrastRatio,
  fibCalls,
  fillMissing,
  fiveDeviceRole,
  grade,
  histogram,
  insertionSortPasses,
  isAlgorithmRepresentation,
  isFiveDevice,
  isInfoSystemElement,
  leastSquares,
  linearSearchComparisons,
  mean,
  median,
  mode,
  movingAverage,
  networkAddress,
  nyquistOk,
  parityOk,
  passwordCombinations,
  pearson,
  pivotSum,
  protocolAnswer,
  quotationOk,
  quantile,
  queueTrial,
  RLE_MAX_LENGTH,
  rleEncode,
  rollDice,
  sanitizeRleInput,
  seededRng,
  selectionSortPasses,
  simulatePackets,
  simulateSurveyResult,
  slanderResponseOk,
  SOLVE_STEPS,
  SURVEY_CHECK_BIASES,
  SURVEY_TRUE_RATE,
  soundBytes,
  stddev,
  stepAt,
  subnetHosts,
  subnetMask,
  sumTo,
  transferSeconds,
  type Rng,
  type SalesRecord,
  wifiLevel,
} from '../src/labs/sim'
import { questionById, questions } from '../src/content/questions'

const fixedRng = (values: number[]): Rng => {
  let i = 0
  return () => values[i++ % values.length]
}

describe('パケットロスのシミュレーション', () => {
  it('損失率0%なら全パケットが1回で届く', () => {
    const run = simulatePackets(12, 0, 3, seededRng(1))
    expect(run.firstTry).toBe(12)
    expect(run.retried).toBe(0)
    expect(run.failed).toBe(0)
    expect(run.sent).toBe(12)
  })

  it('損失率100%なら上限回数まで送って未達になる', () => {
    const run = simulatePackets(4, 100, 3, seededRng(1))
    expect(run.failed).toBe(4)
    expect(run.sent).toBe(12)
    expect(run.packets.every((p) => p.attempts === 3 && !p.delivered)).toBe(true)
  })

  it('失われたパケットだけ再送し、成功した回数を数える', () => {
    const run = simulatePackets(3, 50, 3, fixedRng([0.1, 0.9, 0.9, 0.1, 0.1, 0.1]))
    expect(run.packets[0]).toEqual({ id: 1, attempts: 2, delivered: true })
    expect(run.packets[1]).toEqual({ id: 2, attempts: 1, delivered: true })
    expect(run.packets[2]).toEqual({ id: 3, attempts: 3, delivered: false })
    expect(run.firstTry).toBe(1)
    expect(run.retried).toBe(1)
    expect(run.failed).toBe(1)
    expect(run.sent).toBe(6)
  })

  it('同じ種なら同じ結果になる', () => {
    expect(simulatePackets(20, 20, 3, seededRng(7))).toEqual(simulatePackets(20, 20, 3, seededRng(7)))
  })
})

describe('シーザー暗号', () => {
  it('英字をずらし、26で一周する', () => {
    expect(caesarShift('HELLO', 3)).toBe('KHOOR')
    expect(caesarShift('KHOOR', -3)).toBe('HELLO')
    expect(caesarShift('XYZ', 3)).toBe('ABC')
    expect(caesarShift('HELLO', 26)).toBe('HELLO')
  })

  it('小文字は小文字のまま、英字以外は変えない', () => {
    expect(caesarShift('Abc 123!', 1)).toBe('Bcd 123!')
  })
})

describe('探索の比較回数', () => {
  it('最悪の位置を探すときの回数を返す', () => {
    expect(comparisonCounts(16, 16)).toEqual({ linear: 16, binary: 5 })
    expect(comparisonCounts(1024, 1024)).toEqual({ linear: 1024, binary: 11 })
  })

  it('先頭に近い値は二分探索でもすぐ見つかる', () => {
    expect(comparisonCounts(100, 50).binary).toBe(1)
  })
})

describe('平均値と中央値', () => {
  it('偶数件の中央値は真ん中2つの平均', () => {
    expect(mean([2, 3, 3, 10])).toBe(4.5)
    expect(median([2, 3, 3, 10])).toBe(3)
    expect(median([1, 2, 3, 4])).toBe(2.5)
    expect(mean([])).toBe(0)
    expect(median([])).toBe(0)
  })

  it('元の配列を並べ替えない', () => {
    const values = [3, 1, 2]
    median(values)
    expect(values).toEqual([3, 1, 2])
  })
})

describe('色・圧縮・音の計算', () => {
  it('コントラスト比を返す', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21)
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1)
    expect(contrastRatio('#767676', '#ffffff')).toBeGreaterThan(4.5)
  })

  it('ランレングス符号に置き換える', () => {
    expect(rleEncode('AAAAABBBCCDAA')).toEqual({
      encoded: '5A3B2C1D2A',
      original: 13,
      compressed: 10,
    })
    expect(rleEncode('')).toEqual({ encoded: '', original: 0, compressed: 0 })
    expect(rleEncode('AB').compressed).toBeGreaterThan(2)
  })

  it('RLEの入力はA–Zと空白・最大24文字に整え、除去と切り捨てを数える', () => {
    // 対象外の文字（日本語・数字・記号）は除去され、その数が返る
    expect(sanitizeRleInput('abcあいう123')).toEqual({ text: 'ABC', removed: 6, truncated: 0 })
    // 小文字は除去ではなく大文字に変換される
    expect(sanitizeRleInput('aBc')).toEqual({ text: 'ABC', removed: 0, truncated: 0 })
    // 上限を超えた分は切り捨てられ、その数が返る
    const long = 'A'.repeat(RLE_MAX_LENGTH + 10)
    expect(sanitizeRleInput(long)).toEqual({ text: 'A'.repeat(RLE_MAX_LENGTH), removed: 0, truncated: 10 })
    // 除去と切り捨てが同時に起きることもある
    const both = 'A'.repeat(RLE_MAX_LENGTH + 5) + 'あいう'
    expect(sanitizeRleInput(both)).toEqual({
      text: 'A'.repeat(RLE_MAX_LENGTH),
      removed: 3,
      truncated: 5,
    })
    expect(sanitizeRleInput('')).toEqual({ text: '', removed: 0, truncated: 0 })
  })

  it('音のデータ量をバイトで返す', () => {
    expect(soundBytes(44.1, 16, 1)).toBe(88200)
    expect(soundBytes(8, 8, 10)).toBe(80000)
  })
})

describe('ネットワークの計算', () => {
  it('ビット列を10進数に変換する', () => {
    expect(bitsToValue([1, 0, 1, 0])).toBe(10)
    expect(bitsToValue([1, 1, 1, 1, 1, 1, 1, 1])).toBe(255)
  })

  it('ビット演算を桁ごとに行う', () => {
    const a = [1, 0, 1, 0] as const
    const b = [1, 1, 0, 0] as const
    expect(bitOp(a, b, 'and')).toEqual([1, 0, 0, 0])
    expect(bitOp(a, b, 'or')).toEqual([1, 1, 1, 0])
    expect(bitOp(a, b, 'xor')).toEqual([0, 1, 1, 0])
  })

  it('転送時間とパスワードの組み合わせを返す', () => {
    expect(transferSeconds(100, 100)).toBe(8)
    expect(transferSeconds(100, 0)).toBe(Infinity)
    expect(passwordCombinations(8, 26)).toBe(26 ** 8)
    expect(passwordCombinations(8, 0)).toBe(0)
  })
})

describe('プログラムの計算', () => {
  it('合計・再帰呼び出し・判定を返す', () => {
    expect(sumTo(10)).toBe(55)
    expect(fibCalls(0)).toBe(1)
    expect(fibCalls(5)).toBe(15)
    expect(grade(80)).toBe('A')
    expect(grade(79)).toBe('B')
    expect(grade(40)).toBe('C')
    expect(grade(39)).toBe('D')
  })

  it('乱数でサイコロを振る', () => {
    const run = rollDice(3, fixedRng([0, 0.2, 0.999]))
    expect(run.counts).toEqual([1, 1, 0, 0, 0, 1])
    expect(run.mean).toBe(3)
  })
})

describe('データの集計', () => {
  it('階級に分ける', () => {
    expect(histogram([1, 2, 3, 4], 2)).toEqual([
      { start: 0, count: 1 },
      { start: 2, count: 2 },
      { start: 4, count: 1 },
    ])
    expect(histogram([], 10)).toEqual([])
  })

  it('四分位数と相関係数を返す', () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5)
    expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75)
    expect(pearson([{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }])).toBeCloseTo(1)
    expect(pearson([{ x: 1, y: 3 }, { x: 2, y: 2 }, { x: 3, y: 1 }])).toBeCloseTo(-1)
  })

  it('移動平均と欠損値の扱い', () => {
    expect(movingAverage([1, 2, 3], 2)).toEqual([1, 1.5, 2.5])
    expect(fillMissing([10, null, 20], 'drop')).toEqual([10, 20])
    expect(fillMissing([10, null, 20], 'zero')).toEqual([10, 0, 20])
    expect(fillMissing([10, null, 20], 'mean')).toEqual([10, 15, 20])
  })
})

describe('追加分の計算', () => {
  it('標本化定理の条件を返す', () => {
    expect(nyquistOk(44100, 20000)).toBe(true)
    expect(nyquistOk(8000, 3000)).toBe(true)
    expect(nyquistOk(8000, 4000)).toBe(false)
  })

  it('パリティを検査する', () => {
    expect(parityOk([1, 0, 1, 1, 0, 0, 1, 0, 0], 'even')).toBe(true)
    expect(parityOk([1, 0, 1, 1, 0, 0, 1, 0, 1], 'even')).toBe(false)
    expect(parityOk([1, 0, 1, 1, 0, 0, 1, 0, 1], 'odd')).toBe(true)
  })

  it('サブネットのマスク・ネットワーク・ホスト数を返す', () => {
    expect(subnetMask(24)).toBe('255.255.255.0')
    expect(subnetMask(26)).toBe('255.255.255.192')
    expect(subnetHosts(24)).toBe(254)
    expect(subnetHosts(30)).toBe(2)
    expect(networkAddress('192.168.10.34', 24)).toBe('192.168.10.0')
    expect(networkAddress('10.1.2.3', 8)).toBe('10.0.0.0')
  })

  it('同じ文なら同じチェックサムになる', () => {
    expect(checksum('送金1000円')).toBe(checksum('送金1000円'))
    expect(checksum('送金1000円')).not.toBe(checksum('送金9000円'))
    expect(checksum('abc')).toHaveLength(4)
  })

  it('二分探索で比べた位置を返す', () => {
    expect(binarySearchTrace(16, 1)).toEqual([8, 4, 2, 1])
    expect(binarySearchTrace(16, 16)).toEqual([8, 12, 14, 15, 16])
    expect(binarySearchTrace(16, 0)).toEqual([])
  })

  it('選択ソートのパスごとの配列と交換回数を返す', () => {
    const { passes, swaps } = selectionSortPasses([5, 3, 8, 1, 4])
    expect(passes[0]).toEqual([1, 3, 8, 5, 4])
    expect(passes[passes.length - 1]).toEqual([1, 3, 4, 5, 8])
    expect(swaps).toEqual([1, 0, 1, 0])
  })

  it('最頻値・標準偏差・回帰直線を返す', () => {
    expect(mode([3, 5, 5, 7, 7, 7, 9])).toBe(7)
    expect(mode([1, 2, 2, 3, 3])).toBe(2)
    expect(mode([])).toBe(0)
    expect(stddev([2, 2, 2])).toBe(0)
    expect(stddev([0, 10])).toBe(5)
    const line = leastSquares([
      { x: 0, y: 1 },
      { x: 1, y: 3 },
      { x: 2, y: 5 },
    ])
    expect(line.slope).toBeCloseTo(2)
    expect(line.intercept).toBeCloseTo(1)
  })
})

describe('実験の一覧', () => {
  it('IDが重複せず、関連する問題と分野が一致する', () => {
    expect(new Set(LABS.map((lab) => lab.id)).size).toBe(LABS.length)
    for (const lab of LABS) {
      const question = questionById(lab.questionId)
      expect(question, `${lab.id} の関連問題がない`).toBeDefined()
      expect(question!.fieldId, `${lab.id} の分野が問題と違う`).toBe(lab.fieldId)
      expect(labById(lab.id)).toBe(lab)
      expect(labsByField(lab.fieldId)).toContain(lab)
    }
  })

  it('すべての実験に本体があり、余分な本体がない', () => {
    expect(Object.keys(LAB_COMPONENTS).sort()).toEqual(LABS.map((lab) => lab.id).sort())
  })

  it('実験の関連問題はすべて実在し、1実験につき1問題へ重複なく紐づいている（問題82問のうち実験に紐づく72問）', () => {
    const qIds = new Set(questions.map((q) => q.id))
    const linked = LABS.map((lab) => lab.questionId)
    for (const id of linked) {
      expect(qIds.has(id), `実験の関連問題 ${id} が存在しない`).toBe(true)
    }
    expect(new Set(linked).size).toBe(LABS.length)
    expect(linked.length).toBe(72)
  })

  it('どの実験もSSRで描画できる', () => {
    for (const lab of LABS) {
      const html = renderToStaticMarkup(createElement(LAB_COMPONENTS[lab.id]!))
      expect(html.length, `${lab.id} が空`).toBeGreaterThan(0)
      expect(html, `${lab.id} に実験タイトルがない`).toContain('<h3')
      expect(html, `${lab.id} に結果表示がない`).toContain('role="status"')
    }
  })

  it('RLE実験は入力ルール（A–Zと空白・最大24文字）をラベルに明示する（Issue #7）', () => {
    const html = renderToStaticMarkup(createElement(LAB_COMPONENTS['rle']!))
    expect(html).toContain('A–Zと空白のみ・最大24文字')
  })

  it('survey-design実験は偏りシミュレーションと例示文言を含む（Issue #27）', () => {
    const html = renderToStaticMarkup(createElement(LAB_COMPONENTS['survey-design']!))
    expect(html).toContain('真の支持率（例）')
    expect(html).toContain('表示される結果')
    // 初期状態は4チェックすべて不足なので、ずれの合計分だけ表示結果が動く
    const expectedDelta = SURVEY_CHECK_BIASES.reduce((sum, b) => sum + b.delta, 0)
    expect(html).toContain(`${SURVEY_TRUE_RATE + expectedDelta}%`)
    expect(html).toContain('説明用の例')
  })

  it('今日の実験は一覧から選ばれる', () => {
    expect(LABS).toContain(pickTodaysLab())
  })
})

describe('追加分（17本）の計算', () => {
  it('引用として使えるのは引用の要件を満たす使い方のみ', () => {
    expect(quotationOk('quote')).toBe(true)
    expect(quotationOk('as-is')).toBe(false)
    expect(quotationOk('remix')).toBe(false)
    expect(quotationOk('search')).toBe(false)
  })

  it('情報システムの構成要素を判定する', () => {
    for (const name of ['人', '機器', '技術', '手順', '法規']) {
      expect(isInfoSystemElement(name), name).toBe(true)
    }
    expect(isInfoSystemElement('入力装置')).toBe(false)
    expect(isInfoSystemElement('サーバー')).toBe(false)
  })

  it('問題解決・データ分析のプロセスの順番を判定する', () => {
    expect(SOLVE_STEPS).toEqual(['課題把握', '調査', '立案', '実行', '評価・改善'])
    expect(ANALYSIS_STEPS).toEqual(['仮説を立てる', '収集・整理', '分析', '解釈・結論', '仮説の見直し'])
    expect(stepAt(SOLVE_STEPS, 0, '課題把握')).toBe(true)
    expect(stepAt(SOLVE_STEPS, 0, '実行')).toBe(false)
    expect(stepAt(SOLVE_STEPS, 4, '評価・改善')).toBe(true)
  })

  it('誹謗中傷への対応の当否を返す', () => {
    expect(slanderResponseOk('record')).toBe(true)
    expect(slanderResponseOk('revenge')).toBe(false)
    expect(slanderResponseOk('spread')).toBe(false)
    expect(slanderResponseOk('ignore')).toBe(false)
  })

  it('用途に対応するプロトコルと攻撃名を返す', () => {
    expect(protocolAnswer('web')).toBe('HTTP')
    expect(protocolAnswer('mail')).toBe('SMTP')
    expect(protocolAnswer('dns')).toBe('DNS')
    expect(protocolAnswer('dhcp')).toBe('DHCP')
    expect(attackNameFor('phish')).toBe('フィッシング')
    expect(attackNameFor('dos')).toBe('DoS攻撃')
  })

  it('無線LANの暗号化の強さを返す', () => {
    expect(wifiLevel('none')).toBe(0)
    expect(wifiLevel('wep')).toBe(1)
    expect(wifiLevel('wpa2')).toBe(2)
    expect(wifiLevel('wpa3')).toBe(3)
  })

  it('逐次探索の比較回数を返す', () => {
    expect(linearSearchComparisons([42, 7, 85], 42)).toBe(1)
    expect(linearSearchComparisons([42, 7, 85], 85)).toBe(3)
    expect(linearSearchComparisons([42, 7, 85], 99)).toBe(3)
  })

  it('挿入ソートのパスごとの配列と挿入位置を返す', () => {
    const { passes, positions } = insertionSortPasses([3, 1, 4, 1, 5])
    expect(passes[0]).toEqual([1, 3, 4, 1, 5])
    expect(passes[1]).toEqual([1, 3, 4, 1, 5])
    expect(passes[2]).toEqual([1, 1, 3, 4, 5])
    expect(passes[passes.length - 1]).toEqual([1, 1, 3, 4, 5])
    expect(positions[0]).toBe(1)
    expect(insertionSortPasses([1, 2]).passes).toEqual([[1, 2]])
  })

  it('五大装置の役割を判定する', () => {
    expect(fiveDeviceRole('入力装置')).toBe('input')
    expect(fiveDeviceRole('演算装置')).toBe('alu')
    expect(fiveDeviceRole('通信装置')).toBe('other')
    for (const name of ['入力装置', '出力装置', '記憶装置', '制御装置', '演算装置']) {
      expect(isFiveDevice(name), name).toBe(true)
    }
    expect(isFiveDevice('放送装置')).toBe(false)
  })

  it('待ち行列のシミュレーションは決定的な乱数で再現できる', () => {
    const call = () => queueTrial(5, 3, 4, 2, seededRng(7))
    expect(call()).toEqual(call())
    // 対応時間が短ければ並びは発生しない（jitter ありでも1人ずつ）
    const calm = queueTrial(10, 3, 1, 2, seededRng(3))
    expect(calm.maxInLine).toBe(1)
    expect(calm.totalWait).toBe(0)
    // 対応時間が到着間隔より長ければ列が伸びる
    const busy = queueTrial(10, 3, 4, 0, seededRng(3))
    expect(busy.maxInLine).toBeGreaterThan(1)
    expect(busy.totalWait).toBeGreaterThan(0)
  })

  it('アルゴリズムの表現方法を判定する', () => {
    expect(isAlgorithmRepresentation('フローチャート')).toBe(true)
    expect(isAlgorithmRepresentation('疑似言語')).toBe(true)
    expect(isAlgorithmRepresentation('プログラム言語')).toBe(true)
    expect(isAlgorithmRepresentation('会計帳簿')).toBe(false)
  })

  it('階級への割り当て・相関の考察・前月との差を返す', () => {
    expect(classIndexOf(158, 0, 5)).toBe(31)
    expect(classIndexOf(158, 1, 5)).toBe(31)
    expect(classIndexOf(159, 0, 5)).toBe(31)
    expect(classIndexOf(161, 0, 5)).toBe(32)
    expect(causationClaimOk('certain')).toBe(false)
    expect(causationClaimOk('reverse')).toBe(true)
    expect(causationClaimOk('third')).toBe(true)
    expect(causationClaimOk('chance')).toBe(false)
    expect(changeFromPrevious([100, 120, 110], 1)).toBe(20)
    expect(changeFromPrevious([100, 120, 110], 2)).toBe(-10)
    expect(changeFromPrevious([100, 120, 110], 0)).toBeNull()
  })

  it('ピボットテーブルの集計を返す', () => {
    const records: SalesRecord[] = [
      { item: '鉛筆', month: 4, sales: 30 },
      { item: '鉛筆', month: 5, sales: 10 },
      { item: 'ノート', month: 4, sales: 5 },
      { item: 'ノート', month: 5, sales: 7 },
    ]
    const byItem = pivotSum(records, 'item')
    expect(byItem.rows).toEqual(['鉛筆', 'ノート'])
    expect(byItem.cols).toEqual(['4', '5'])
    expect(byItem.sums[0]).toEqual([30, 10])
    expect(byItem.sums[1]).toEqual([5, 7])
    expect(byItem.rowTotals).toEqual([40, 12])
    expect(byItem.colTotals).toEqual([35, 17])
    const byMonth = pivotSum(records, 'month')
    expect(byMonth.rows).toEqual(['4', '5'])
    expect(byMonth.cols).toEqual(['鉛筆', 'ノート'])
    expect(byMonth.sums[0]).toEqual([30, 5])
  })
})

describe('アンケート設計の偏りシミュレーション（Issue #27）', () => {
  it('4つのチェックのラベルは従来の4点と一致する', () => {
    expect(SURVEY_CHECK_BIASES.map((b) => b.label)).toEqual([
      '選択肢が重ならない',
      '選択肢がすべてを網羅している',
      '中立な聞き方になっている',
      '回答者に偏りがない',
    ])
    expect(SURVEY_TRUE_RATE).toBe(50)
  })

  it('4つそろえば表示結果は真の値と一致する', () => {
    const sim = simulateSurveyResult(SURVEY_TRUE_RATE, [true, true, true, true])
    expect(sim.trueRate).toBe(50)
    expect(sim.shownRate).toBe(50)
    expect(sim.totalDelta).toBe(0)
    expect(sim.missing).toEqual([])
  })

  it('不足チェックの分だけ表示結果がずれ、どの点がいくらずらしたかわかる', () => {
    const all = simulateSurveyResult(SURVEY_TRUE_RATE, [false, false, false, false])
    const expectedDelta = SURVEY_CHECK_BIASES.reduce((sum, b) => sum + b.delta, 0)
    expect(all.totalDelta).toBe(expectedDelta)
    expect(all.shownRate).toBe(SURVEY_TRUE_RATE + expectedDelta)
    expect(all.missing).toEqual(SURVEY_CHECK_BIASES.map((b) => ({ ...b })))

    const some = simulateSurveyResult(SURVEY_TRUE_RATE, [true, false, true, false])
    expect(some.missing.map((m) => m.label)).toEqual([
      '選択肢がすべてを網羅している',
      '回答者に偏りがない',
    ])
    expect(some.totalDelta).toBe(SURVEY_CHECK_BIASES[1]!.delta + SURVEY_CHECK_BIASES[3]!.delta)
    expect(some.shownRate).toBe(SURVEY_TRUE_RATE + some.totalDelta)
  })

  it('表示結果は0〜100に収まる', () => {
    expect(simulateSurveyResult(95, [false, false, false, false]).shownRate).toBe(100)
    expect(simulateSurveyResult(5, [true, true, true, false]).shownRate).toBe(0)
  })

  it('met が足りないチェックは不足として扱う', () => {
    expect(simulateSurveyResult(50, [true]).missing).toHaveLength(3)
    expect(simulateSurveyResult(50, []).missing).toHaveLength(4)
  })
})
