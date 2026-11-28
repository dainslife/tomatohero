// 스펙 §4 상태 — 플랫폼 비의존 vanilla 스토어(zustand/vanilla).
// 웹/모바일 UI는 각자 useStore(gameStore, selector)로 바인딩한다.
// 모든 액션은 순수 도메인 함수를 호출하고 상태 변경 후 saveState로 영속화한다.

import { createStore } from 'zustand/vanilla'
import type { AppState, Quest, Rush, Todo } from '../domain/types'
import { applyDailyVisit } from '../domain/streak'
import { questXp, levelFor, SESSION_XP, RUSH_BONUS } from '../domain/xp'
import { applyDamage, rolloverWeek, weekKeyOf, PRESET_QUESTS } from '../domain/raid'
import {
  defaultState,
  loadState,
  saveState,
  exportJson,
  resetTodos,
  todayKey,
  type KeyValueStorage,
} from '../storage/storage'

let idCounter = 0
function nextId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now()}-${idCounter}`
}

export const gameStore = createStore<AppState>()(() => defaultState(todayKey()))

/** UI 메타 상태 — 파손 복구 안내 등 앱 데이터 외 신호 */
export const metaStore = createStore<{ corrupted: boolean }>()(() => ({ corrupted: false }))

/** 액션 공통: 최상위 필드 교체 + 영속화 */
function update(recipe: (s: AppState) => Partial<AppState>, storage: KeyValueStorage): void {
  gameStore.setState((s) => {
    const next = { ...s, ...recipe(s) }
    saveState(next, storage)
    return next
  })
}

/**
 * 부팅 처리: 일일 방문(스트릭·호감도), 주간 롤오버, 투두 일일 리셋, 프리셋 재시드를 순서대로 적용한다.
 * 순수 함수 — boot 액션과 테스트가 함께 사용한다.
 */
export function bootState(state: AppState, today: string): AppState {
  const visited = applyDailyVisit(
    { streak: state.streak, affection: state.affection, lastUsedDate: state.lastUsedDate },
    today,
  )
  let next: AppState = {
    ...state,
    streak: visited.streak,
    affection: visited.affection,
    lastUsedDate: visited.lastUsedDate,
  }
  const weekKey = weekKeyOf(today)
  if (weekKey !== next.raid.weekKey) {
    next = { ...next, raid: rolloverWeek(next.raid, weekKey) }
  }
  if (next.lastTodoReset !== today) {
    const todos = resetTodos(next.todos, next.lastTodoReset, today)
    next = {
      ...next,
      todos: todos.todos,
      archivedTodos: [...next.archivedTodos, ...todos.archivedTodos],
      lastTodoReset: todos.lastTodoReset,
    }
  }
  // 프리셋 퀘스트는 매일 되살아나는 상설 카테고리다 (커스텀 퀘스트는 일회성).
  const missing = PRESET_QUESTS.filter(
    (p) => !next.quests.some((q) => q.kind === 'preset' && q.title === p.title),
  )
  if (missing.length > 0) {
    const presets: Quest[] = missing.map((q, i) => ({
      ...q,
      id: `preset-${next.quests.length + i + 1}`,
      kind: 'preset' as const,
      createdAt: today,
    }))
    next = { ...next, quests: [...next.quests, ...presets] }
  }
  return next
}

/** 다음 주 진입 판정만 담당하는 순수 함수 (테스트용) */
export function rolloverIfNeeded(state: AppState, today: string): AppState {
  const weekKey = weekKeyOf(today)
  if (weekKey !== state.raid.weekKey) {
    return { ...state, raid: rolloverWeek(state.raid, weekKey) }
  }
  return state
}

/**
 * 부팅: 저장소에서 로드한 상태에 부팅 처리를 적용해 스토어에 반영한다.
 * 스토어 초기화와 이중 로드가 되어도 무해하다.
 */
export function boot(today: string, storage: KeyValueStorage): AppState {
  const { state, corrupted } = loadState(storage)
  const next = bootState(state, today)
  gameStore.setState(next)
  metaStore.setState({ corrupted })
  saveState(next, storage)
  return next
}

export function completeQuest(questId: string, storage: KeyValueStorage): void {
  update((s) => {
    const quest = s.quests.find((q) => q.id === questId)
    if (!quest) return {}
    return {
      quests: s.quests.filter((q) => q.id !== questId),
      totalXp: s.totalXp + questXp(quest.minutes, quest.tags.length),
      raid: applyDamage(s.raid, 'quest'),
    }
  }, storage)
}

export function addQuest(
  input: { title: string; description: string; minutes: number; tags: string[] },
  storage: KeyValueStorage,
): void {
  update((s) => {
    const quest: Quest = {
      id: nextId('udq'),
      title: input.title,
      description: input.description,
      minutes: input.minutes,
      tags: input.tags,
      kind: 'custom',
      createdAt: todayKey(),
    }
    return { quests: [...s.quests, quest] }
  }, storage)
}

export function addTodo(
  text: string,
  linkedQuestId: string | null,
  today: string,
  storage: KeyValueStorage,
): void {
  update((s) => {
    const todo: Todo = { id: nextId('todo'), text, done: false, linkedQuestId, dateKey: today }
    return { todos: [...s.todos, todo] }
  }, storage)
}

export function toggleTodo(id: string, storage: KeyValueStorage, today: string = todayKey()): void {
  update((s) => {
    const todo = s.todos.find((t) => t.id === id)
    if (!todo) return {}
    return {
      todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done, dateKey: today } : t)),
      // 미완료 → 완료 전환일 때만 레이드 기여
      raid: todo.done ? s.raid : applyDamage(s.raid, todo.linkedQuestId ? 'linkedTodo' : 'todo'),
    }
  }, storage)
}

export function deleteTodo(id: string, storage: KeyValueStorage): void {
  update((s) => ({ todos: s.todos.filter((t) => t.id !== id) }), storage)
}

export function recordSession(
  minutes: number,
  dateKey: string,
  storage: KeyValueStorage,
  questId?: string,
): void {
  update((s) => {
    const next: Partial<AppState> = { totalXp: s.totalXp + SESSION_XP }
    if (questId) {
      next.quests = s.quests.map((q) =>
        q.id === questId ? { ...q, accumulatedMinutes: (q.accumulatedMinutes ?? 0) + minutes } : q,
      )
    }
    void dateKey
    return next
  }, storage)
}

export function startRush(title: string, today: string, storage: KeyValueStorage): void {
  update(
    () => {
      const rush: Rush = { id: nextId('rush'), title, startDate: today, progress: {} }
      return { rush }
    },
    storage,
  )
}

export function checkRush(dateKey: string, storage: KeyValueStorage): void {
  update((s) => {
    if (!s.rush) return {}
    const progress = { ...s.rush.progress, [dateKey]: !s.rush.progress[dateKey] }
    const days = Object.values(progress).filter(Boolean).length
    if (days >= 3) {
      return {
        rush: null,
        totalXp: s.totalXp + RUSH_BONUS,
        raid: applyDamage(s.raid, 'rush'),
      }
    }
    return { rush: { ...s.rush, progress } }
  }, storage)
}

export function setWeeklyGoal(goal: number, storage: KeyValueStorage): void {
  update((s) => {
    const clamped = Math.max(1, Math.round(goal))
    // 현재 주 HP 유지 — 다음 주 롤오버 때 rolloverWeek가 pendingGoal을 적용한다.
    return { raid: { ...s.raid, pendingGoal: clamped } }
  }, storage)
}

export function exportBackup(_storage: KeyValueStorage): string {
  return exportJson(gameStore.getState())
}

/**
 * 날짜가 바뀌었으면(자정 경과, 백그라운드 탭) 부팅 처리를 다시 적용한다.
 * 이미 최신이면 아무 것도 하지 않는다.
 */
export function refreshIfNeeded(today: string, storage: KeyValueStorage): void {
  const s = gameStore.getState()
  const stale =
    s.lastUsedDate !== today ||
    s.lastTodoReset !== today ||
    weekKeyOf(today) !== s.raid.weekKey
  if (stale) {
    boot(today, storage)
  }
}

/** 현재 레벨 (파생값) */
export function currentLevel(state: AppState = gameStore.getState()): number {
  return levelFor(state.totalXp)
}
