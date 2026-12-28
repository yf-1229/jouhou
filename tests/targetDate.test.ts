import { describe, expect, it } from 'vitest'
import {
  daysUntilTarget,
  formatTargetPlan,
  pacePerDay,
  parseTargetDate,
  targetDatePlan,
} from '../src/lib/targetDate'

/* ---------- parseTargetDate: 不正な日付文字列は未設定扱い（Issue #28） ---------- */

describe('parseTargetDate', () => {
  it('正しい YYYY-MM-DD はそのまま返す', () => {
    expect(parseTargetDate('2027-01-17')).toBe('2027-01-17')
    expect(parseTargetDate('2026-02-28')).toBe('2026-02-28')
    expect(parseTargetDate('2028-02-29')).toBe('2028-02-29') // うるう年は有効
  })

  it('前後の空白は取り除いて検証する', () => {
    expect(parseTargetDate(' 2027-01-17 ')).toBe('2027-01-17')
  })

  it('null / undefined / 空文字は未設定（null）', () => {
    expect(parseTargetDate(null)).toBeNull()
    expect(parseTargetDate(undefined)).toBeNull()
    expect(parseTargetDate('')).toBeNull()
    expect(parseTargetDate('   ')).toBeNull()
  })

  it('形式が違う文字列は未設定（null）', () => {
    expect(parseTargetDate('2027/01/17')).toBeNull()
    expect(parseTargetDate('2027-1-7')).toBeNull()
    expect(parseTargetDate('not-a-date')).toBeNull()
    expect(parseTargetDate('2027-01-17T00:00:00Z')).toBeNull()
  })

  it('実在しない日付（月13・2月30日・うるう年でない2月29日）は未設定（null）', () => {
    expect(parseTargetDate('2027-13-01')).toBeNull()
    expect(parseTargetDate('2027-02-30')).toBeNull()
    expect(parseTargetDate('2027-02-29')).toBeNull()
    expect(parseTargetDate('2027-00-10')).toBeNull()
    expect(parseTargetDate('2027-01-00')).toBeNull()
  })
})

/* ---------- daysUntilTarget: JST の日付境界での日数 ---------- */

describe('daysUntilTarget', () => {
  it('当日は 0', () => {
    expect(daysUntilTarget('2026-12-28', '2026-12-28')).toBe(0)
  })

  it('未来日は正の日数（月またぎ・年またぎも正しく数える）', () => {
    expect(daysUntilTarget('2026-12-29', '2026-12-28')).toBe(1)
    expect(daysUntilTarget('2027-01-01', '2026-12-28')).toBe(4)
    expect(daysUntilTarget('2027-01-17', '2026-12-28')).toBe(20)
    expect(daysUntilTarget('2026-12-31', '2026-12-01')).toBe(30)
  })

  it('過去日は負数', () => {
    expect(daysUntilTarget('2026-12-27', '2026-12-28')).toBe(-1)
    expect(daysUntilTarget('2026-01-01', '2026-12-28')).toBe(-361)
  })
})

/* ---------- pacePerDay: ゼロ除算・負数にならない安全なペース ---------- */

describe('pacePerDay', () => {
  it('残り日数があるときは切り上げ（端数を切り捨てない）', () => {
    expect(pacePerDay(72, 10)).toBe(8) // 7.2 → 8
    expect(pacePerDay(10, 3)).toBe(4) // 3.33… → 4
    expect(pacePerDay(7, 7)).toBe(1)
    expect(pacePerDay(1, 30)).toBe(1)
  })

  it('未回答0問ならペース0', () => {
    expect(pacePerDay(0, 10)).toBe(0)
    expect(pacePerDay(0, 0)).toBe(0)
    expect(pacePerDay(0, -3)).toBe(0)
  })

  it('当日（残り0日）はゼロ除算せず残りすべてを今日のペースにする', () => {
    expect(pacePerDay(12, 0)).toBe(12)
  })

  it('過去日（残り負数）も負数やゼロ除算にならず残りすべてを返す', () => {
    expect(pacePerDay(12, -5)).toBe(12)
  })
})

/* ---------- targetDatePlan: 未設定・不正値は null ---------- */

describe('targetDatePlan', () => {
  const today = '2026-12-28'

  it('目標日が未設定なら null（ホームは従来表示のまま）', () => {
    expect(targetDatePlan({ targetDate: undefined, today, unanswered: 72 })).toBeNull()
    expect(targetDatePlan({ targetDate: null, today, unanswered: 72 })).toBeNull()
    expect(targetDatePlan({ targetDate: '', today, unanswered: 72 })).toBeNull()
  })

  it('不正な日付文字列は未設定として null', () => {
    expect(targetDatePlan({ targetDate: '2027-13-40', today, unanswered: 72 })).toBeNull()
    expect(targetDatePlan({ targetDate: 'not-a-date', today, unanswered: 72 })).toBeNull()
  })

  it('未来の目標日: 残り日数・未回答・ペース（切り上げ）を返す', () => {
    expect(targetDatePlan({ targetDate: '2027-01-07', today, unanswered: 72 })).toEqual({
      targetDate: '2027-01-07',
      daysLeft: 10,
      unanswered: 72,
      pacePerDay: 8,
    })
  })

  it('当日が目標日: 残り0日・ペースは未回答すべて', () => {
    expect(targetDatePlan({ targetDate: today, today, unanswered: 12 })).toEqual({
      targetDate: today,
      daysLeft: 0,
      unanswered: 12,
      pacePerDay: 12,
    })
  })

  it('過去の目標日: daysLeft は負だがペースは負数・ゼロ除算にならない', () => {
    const plan = targetDatePlan({ targetDate: '2026-12-20', today, unanswered: 5 })
    expect(plan).not.toBeNull()
    expect(plan!.daysLeft).toBe(-8)
    expect(plan!.pacePerDay).toBe(5)
  })

  it('未回答0問ならペース0', () => {
    const plan = targetDatePlan({ targetDate: '2027-01-07', today, unanswered: 0 })
    expect(plan!.unanswered).toBe(0)
    expect(plan!.pacePerDay).toBe(0)
  })
})

/* ---------- formatTargetPlan: 表示文言 ---------- */

describe('formatTargetPlan', () => {
  it('「試験まであと○日／未回答○問／今日は○問ペース」の形式で返す', () => {
    expect(
      formatTargetPlan({ targetDate: '2027-01-07', daysLeft: 10, unanswered: 72, pacePerDay: 8 }),
    ).toBe('試験まであと10日／未回答72問／今日は8問ペース')
  })

  it('当日は「あと0日」', () => {
    expect(
      formatTargetPlan({ targetDate: '2026-12-28', daysLeft: 0, unanswered: 3, pacePerDay: 3 }),
    ).toBe('試験まであと0日／未回答3問／今日は3問ペース')
  })

  it('過去日は負数の日数を見せず「あと0日」で安全に表示する', () => {
    expect(
      formatTargetPlan({ targetDate: '2026-12-20', daysLeft: -8, unanswered: 5, pacePerDay: 5 }),
    ).toBe('試験まであと0日／未回答5問／今日は5問ペース')
  })
})
