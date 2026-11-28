// 액션 바인딩 — 코어 액션에 웹 저장소 어댑터를 주입한다.
// 컴포넌트는 어댑터를 몰라도 되도록 웹용 시그니처를 제공한다.

import {
  boot as bootCore,
  completeQuest as completeQuestCore,
  addQuest as addQuestCore,
  addTodo as addTodoCore,
  toggleTodo as toggleTodoCore,
  deleteTodo as deleteTodoCore,
  recordSession as recordSessionCore,
  startRush as startRushCore,
  checkRush as checkRushCore,
  setWeeklyGoal as setWeeklyGoalCore,
  exportBackup as exportBackupCore,
  refreshIfNeeded as refreshIfNeededCore,
} from '@tomatohero/core'
import { localStorageAdapter } from './local-storage'

export function boot(today: string) {
  return bootCore(today, localStorageAdapter)
}

export function completeQuest(questId: string) {
  completeQuestCore(questId, localStorageAdapter)
}

export function addQuest(input: { title: string; description: string; minutes: number; tags: string[] }) {
  addQuestCore(input, localStorageAdapter)
}

export function addTodo(text: string, linkedQuestId: string | null, today: string) {
  addTodoCore(text, linkedQuestId, today, localStorageAdapter)
}

export function toggleTodo(id: string) {
  toggleTodoCore(id, localStorageAdapter)
}

export function deleteTodo(id: string) {
  deleteTodoCore(id, localStorageAdapter)
}

export function recordSession(minutes: number, dateKey: string, questId?: string) {
  recordSessionCore(minutes, dateKey, localStorageAdapter, questId)
}

export function startRush(title: string, today: string) {
  startRushCore(title, today, localStorageAdapter)
}

export function checkRush(dateKey: string, _today: string) {
  checkRushCore(dateKey, localStorageAdapter)
}

export function setWeeklyGoal(goal: number) {
  setWeeklyGoalCore(goal, localStorageAdapter)
}

export function exportBackup(): string {
  return exportBackupCore(localStorageAdapter)
}

export function refreshIfNeeded(today: string) {
  refreshIfNeededCore(today, localStorageAdapter)
}
