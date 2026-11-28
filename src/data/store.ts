// 스펙 §4 상태 — 단일 Zustand 스토어. 모든 액션은 순수 도메인 함수를 호출하고
// 상태 변경 후 saveState로 영속화한다.

import { create } from 'zustand'
import type { AppState, Quest, Rush, Todo } from '../domain/types'
import { applyDailyVisit } from '../domain/streak'
import { questXp, levelFor, SESSION_XP, RUSH_BONUS } from '../domain/xp'
import { applyDamage, rolloverWeek, weekKeyOf, PRESET_QUESTS } from '../domain/raid'
import { loadState, saveState, exportJson, resetTodos } from '../data/storage'

export type GameActions = {
  completeQuest: (questId: string) => void
  addQuest: (input: { title: string; description: string; minutes: number; tags: string[] }) => void
  addTodo: (text: string, linkedQuestId: string | null, today: string) => void
  toggleTodo: (id: string, today?: string) => void
  deleteTodo: (id: string) => void
  recordSession: (minutes: number, dateKey: string) => void
  startRush: (title: string, today: string) => void
  checkRush: (dateKey: string, today: string) => void
  setWeeklyGoal: (goal: number) => void
  exportBackup: () => string
}

let idCounter = 0
function nextId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now()}-${idCounter}`
}

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** 액션 공통: 최상위 필드 교체 + 영속화 */
function update(recipe: (draft: AppState) => Partial<AppState>): void {
  useGame.setState((s) => {
    const next = { ...s, ...recipe(s) }
    saveState(next)
    return next
  })
}

/**
 * 부팅 처리: 일일 방문(스트릭·호감도), 주간 롤오버, 투두 일일 리셋을 순서대로 적용한다.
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

export const useGame = create<AppState>()(() => loadState().state)

export function boot(today: string): AppState {
  const next = bootState(loadState().state, today)
  saveState(next)
  return next
}

export function completeQuest(questId: string): void {
  update((s) => {
    const quest = s.quests.find((q) => q.id === questId)
    if (!quest) return {}
    return {
      quests: s.quests.filter((q) => q.id !== questId),
      totalXp: s.totalXp + questXp(quest.minutes, quest.tags.length),
      raid: applyDamage(s.raid, 'quest'),
    }
  })
}

export function addQuest(input: { title: string; description: string; minutes: number; tags: string[] }): void {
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
  })
}

export function addTodo(text: string, linkedQuestId: string | null, today: string): void {
  update((s) => {
    const todo: Todo = { id: nextId('todo'), text, done: false, linkedQuestId, dateKey: today }
    return { todos: [...s.todos, todo] }
  })
}

export function toggleTodo(id: string, today: string = todayKey()): void {
  update((s) => {
    const todo = s.todos.find((t) => t.id === id)
    if (!todo) return {}
    return {
      todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done, dateKey: today } : t)),
      // 미완료 → 완료 전환일 때만 레이드 기여
      raid: todo.done ? s.raid : applyDamage(s.raid, todo.linkedQuestId ? 'linkedTodo' : 'todo'),
    }
  })
}

export function deleteTodo(id: string): void {
  update((s) => ({ todos: s.todos.filter((t) => t.id !== id) }))
}

export function recordSession(_minutes: number, _dateKey: string): void {
  update((s) => ({ totalXp: s.totalXp + SESSION_XP }))
}

export function startRush(title: string, today: string): void {
  update((_s) => {
    const rush: Rush = { id: nextId('rush'), title, startDate: today, progress: {} }
    return { rush }
  })
}

export function checkRush(dateKey: string, _today: string): void {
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
  })
}

export function setWeeklyGoal(goal: number): void {
  update((s) => {
    const clamped = Math.max(1, Math.round(goal))
    // 목표 변경은 damage 클램프에 즉시 반영되어 현재 주 HP가 줄어들 수 있으므로
    // 다음 주 롤오버 때 newRaid가 반영하도록 here에서는 기록만 유지한다.
    return { raid: { ...s.raid, weeklyGoal: clamped } }
  })
}

export function exportBackup(): string {
  return exportJson(useGame.getState())
}

/** 현재 레벨 (파생값) */
export function currentLevel(state: AppState = useGame.getState()): number {
  return levelFor(state.totalXp)
}

/** 프리셋 퀘스트 시딩: preset이 하나도 없으면 채운다 */
export function ensurePresets(today: string): void {
  const s = useGame.getState()
  if (s.quests.every((q) => q.kind !== 'preset')) {
    const presets: Quest[] = PRESET_QUESTS.map((q, i) => ({
      ...q,
      id: `preset-${i + 1}`,
      kind: 'preset' as const,
      createdAt: today,
    }))
    update(() => ({ quests: [...useGame.getState().quests, ...presets] }))
  }
}
