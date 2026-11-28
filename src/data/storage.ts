// 스펙 §4 영속화 — localStorage 키 tomatohero:v1.
// 파손(깨진 JSON, 필수 필드 누락) 시 기본 상태로 안전 초기화한다.

import type { AppState, Todo } from '../domain/types'
import { newRaid, weekKeyOf, PRESET_QUESTS } from '../domain/raid'

const STORAGE_KEY = 'tomatohero:v1'
const CORRUPT_BACKUP_KEY = 'tomatohero:v1:corrupt-backup'

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function defaultState(today: string): AppState {
  return {
    quests: PRESET_QUESTS.map((q, i) => ({ ...q, id: `preset-${i + 1}`, kind: 'preset' as const, createdAt: today })),
    todos: [],
    archivedTodos: [],
    rush: null,
    totalXp: 0,
    // 기본 상태 생성 = 첫 방문이므로 첫날 스트릭/호감도가 1에서 시작한다.
    streak: 1,
    affection: 1,
    lastUsedDate: today,
    raid: newRaid(weekKeyOf(today), 15),
    lastTodoReset: today,
  }
}

function looksLikeRaid(value: unknown): value is AppState['raid'] {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.weekKey === 'string' &&
    typeof v.bossName === 'string' &&
    typeof v.bossDamage === 'number' &&
    typeof v.weeklyGoal === 'number' &&
    Array.isArray(v.history)
  )
}

function looksLikeRush(value: unknown): value is AppState['rush'] {
  if (value === null) return true
  if (typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return typeof v.id === 'string' && typeof v.title === 'string' && typeof v.startDate === 'string' && typeof v.progress === 'object' && v.progress !== null
}

function looksLikeState(value: unknown): value is AppState {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    Array.isArray(v.quests) &&
    Array.isArray(v.todos) &&
    Array.isArray(v.archivedTodos) &&
    typeof v.totalXp === 'number' &&
    typeof v.streak === 'number' &&
    typeof v.affection === 'number' &&
    typeof v.lastUsedDate === 'string' &&
    looksLikeRaid(v.raid) &&
    looksLikeRush(v.rush) &&
    typeof v.lastTodoReset === 'string'
  )
}

export function loadState(): { state: AppState; corrupted: boolean } {
  const today = todayKey()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { state: defaultState(today), corrupted: false }
    const parsed: unknown = JSON.parse(raw)
    if (!looksLikeState(parsed)) {
      // 파손된 원본을 보존해 두면 사용자가 수동 복구할 수 있다.
      try { localStorage.setItem(CORRUPT_BACKUP_KEY, raw) } catch { /* 보존 실패는 무시 */ }
      return { state: defaultState(today), corrupted: true }
    }
    return { state: parsed, corrupted: false }
  } catch (e) {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw !== null) {
      try { localStorage.setItem(CORRUPT_BACKUP_KEY, raw) } catch { /* 보존 실패는 무시 */ }
    }
    return { state: defaultState(today), corrupted: true }
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 저장 실패(용량 초과 등)는 무시 — 앱은 메모리 상태로 계속 동작한다.
  }
}

export function exportJson(state: AppState): string {
  return JSON.stringify(state, null, 2)
}

/**
 * 일일 투두 리셋(스펙: 매일 자정 기기 기준).
 * lastTodoReset이 오늘이 아니면, 오늘 이전 dateKey의 미완료 투두를 아카이브로 이동한다.
 */
export function resetTodos(
  todos: Todo[],
  lastTodoReset: string,
  today: string,
): { todos: Todo[]; archivedTodos: Todo[]; lastTodoReset: string } {
  if (lastTodoReset === today) {
    return { todos, archivedTodos: [], lastTodoReset }
  }
  const keep: Todo[] = []
  const archived: Todo[] = []
  for (const todo of todos) {
    if (!todo.done && todo.dateKey !== today) {
      archived.push(todo)
    } else {
      keep.push(todo)
    }
  }
  return { todos: keep, archivedTodos: archived, lastTodoReset: today }
}
