// 스펙 §3 뽀모도로 타이머 — 25분 집중 + 5분 휴식, 4사이클마다 15분 긴 휴식.

export type Phase = 'work' | 'shortBreak' | 'longBreak'

export const PHASE_MINUTES: Record<Phase, number> = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
}

/** 세션 종료 후 다음 페이즈. workSessionsBefore는 방금 끝난 것을 포함한 완료 집중 세션 수. */
export function nextPhase(phase: Phase, workSessionsBefore: number): Phase {
  if (phase === 'work') {
    return workSessionsBefore % 4 === 0 ? 'longBreak' : 'shortBreak'
  }
  return 'work'
}
