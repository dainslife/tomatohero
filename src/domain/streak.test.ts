import { describe, expect, it } from 'vitest'
import { applyDailyVisit, type VisitState } from './streak'

describe('applyDailyVisit', () => {
  it('같은 날 재방문: 무변화', () => {
    const state: VisitState = { streak: 5, affection: 5, lastUsedDate: '2026-11-28' }
    expect(applyDailyVisit(state, '2026-11-28')).toEqual(state)
  })

  it('어제 방문: streak+1, affection+1', () => {
    const state: VisitState = { streak: 5, affection: 5, lastUsedDate: '2026-11-27' }
    expect(applyDailyVisit(state, '2026-11-28')).toEqual({
      streak: 6,
      affection: 6,
      lastUsedDate: '2026-11-28',
    })
  })

  it('공백 15일 후 복귀: affection = 10 − 15 + 1 = −4, streak 리셋', () => {
    const state: VisitState = { streak: 10, affection: 10, lastUsedDate: '2026-11-12' }
    expect(applyDailyVisit(state, '2026-11-28')).toEqual({
      streak: 1,
      affection: -4,
      lastUsedDate: '2026-11-28',
    })
  })

  it('공백 10일 후 복귀: affection = 10 − 10 + 1 = 1 (개요 예시: 미사용 10일이면 0 지점 도달)', () => {
    const state: VisitState = { streak: 10, affection: 10, lastUsedDate: '2026-11-17' }
    expect(applyDailyVisit(state, '2026-11-28')).toEqual({
      streak: 1,
      affection: 1,
      lastUsedDate: '2026-11-28',
    })
  })

  it('개월 경계를 넘는 공백 계산 (UTC 기준 일수 차이)', () => {
    const state: VisitState = { streak: 3, affection: 3, lastUsedDate: '2026-10-31' }
    // 11월 1일~27일 공백 = 27일
    expect(applyDailyVisit(state, '2026-11-28')).toEqual({
      streak: 1,
      affection: 3 - 27 + 1,
      lastUsedDate: '2026-11-28',
    })
  })
})
