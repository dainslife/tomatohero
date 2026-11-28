// @tomatohero/core — 플랫폼 비의존 게임 코어.
// 웹/모바일 모두 이 패키지의 도메인·상태·영속화 로직을 재사용한다.

// 도메인 타입과 순수 로직
export * from './domain/types'
export * from './domain/streak'
export * from './domain/xp'
export * from './domain/raid'
export * from './domain/timer'

// 영속화 (저장소 포트 + 로직)
export {
  STORAGE_KEY,
  CORRUPT_BACKUP_KEY,
  defaultState,
  loadState,
  saveState,
  exportJson,
  resetTodos,
  todayKey,
} from './storage/storage'
export type { KeyValueStorage } from './storage/storage'

// 상태 스토어 (vanilla) + 액션
export {
  gameStore,
  metaStore,
  boot,
  bootState,
  rolloverIfNeeded,
  refreshIfNeeded,
  completeQuest,
  addQuest,
  addTodo,
  toggleTodo,
  deleteTodo,
  recordSession,
  startRush,
  checkRush,
  setWeeklyGoal,
  exportBackup,
  currentLevel,
} from './state/store'

// 사이드킥 (프로필 + 대사)
export * from './character/profile'
export { moodFor, pickLine } from './character/dialogue'
export type { Mood, SidekickEvent } from './character/dialogue'
