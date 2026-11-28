// 스펙 §3 사이드킥/호감도 — 연속사용일(스트릭)과 호감도 계산.
// 날짜는 모두 YYYY-MM-DD 문자열. 일수 차이는 UTC 기준으로 계산한다.

export interface VisitState {
  streak: number
  affection: number
  lastUsedDate: string
}

function toUTC(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to) - toUTC(from)) / 86_400_000)
}

/**
 * 하루 첫 방문 시 스트릭·호감도를 갱신한다. 앱을 여는 것 자체가 그 날의 "사용"이다.
 * 확정 규칙 (ADR-0002): 사용한 날 +1, 미사용한 날 −1.
 * - 같은 날 재방문: 무변화
 * - 어제 방문(연속): streak+1, affection+1
 * - 공백 g일(g≥1) 후 복귀: 미사용 g일 −g + 복귀일 +1 = affection − g + 1, streak은 1로 리셋
 *   (예: 10일 연속 사용 → 하루 미사용 시 호감도 9/스트릭 0 → 복귀일 사용 시 호감도 10/스트릭 1)
 */
export function applyDailyVisit(state: VisitState, today: string): VisitState {
  if (state.lastUsedDate === today) {
    return state
  }
  const gap = daysBetween(state.lastUsedDate, today)
  if (gap === 1) {
    return { streak: state.streak + 1, affection: state.affection + 1, lastUsedDate: today }
  }
  // gap ≥ 2: 공백 g = gap − 1일
  const g = gap - 1
  return { streak: 1, affection: state.affection - g + 1, lastUsedDate: today }
}
