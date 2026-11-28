// 토마토 용사님 — 도메인 타입 정의 (스펙 §3)

export type QuestKind = 'preset' | 'custom'

export interface Quest {
  id: string
  title: string
  description: string
  /** 예상 소요 시간(분) */
  minutes: number
  tags: string[]
  kind: QuestKind
  /** ISO 날짜 문자열 YYYY-MM-DD */
  createdAt: string
  /** 이 퀘스트에 연결된 뽀모도로 세션 누적 시간(분) */
  accumulatedMinutes?: number
}

export interface Todo {
  id: string
  text: string
  done: boolean
  linkedQuestId: string | null
  /** YYYY-MM-DD */
  dateKey: string
}

/** 3일 과제(러쉬): 시작일부터 3일간의 일일 진행 */
export interface Rush {
  id: string
  title: string
  /** YYYY-MM-DD */
  startDate: string
  /** key: dateKey → 그 날 진행했는지 */
  progress: Record<string, boolean>
}

export interface RaidHistoryEntry {
  weekKey: string
  won: boolean
}

export interface RaidState {
  /** 해당 주의 월요일 YYYY-MM-DD */
  weekKey: string
  bossName: string
  /** 이번 주 누적 데미지 */
  bossDamage: number
  /** 주간 목표 퀘스트 완료 수 */
  weeklyGoal: number
  /** 다음 주부터 적용할 목표 (변경 요청 시 현재 주 HP 유지를 위해 보류) */
  pendingGoal?: number
  history: RaidHistoryEntry[]
}

export interface AppState {
  quests: Quest[]
  todos: Todo[]
  /** 일일 리셋으로 넘어간 미완료 투두 */
  archivedTodos: Todo[]
  rush: Rush | null
  totalXp: number
  streak: number
  affection: number
  lastUsedDate: string
  raid: RaidState
  /** 마지막 투두 일일 리셋을 실행한 dateKey */
  lastTodoReset: string
}
