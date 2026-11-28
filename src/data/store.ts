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
  const missing = PRESET_QUESTS.filter((p) => !next.quests.some((q) => q.kind === 'preset' && q.title === p.title))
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

export const useGame = create<AppState>()(() => loadState().state)

/** UI 메타 상태 — 파손 복구 안내 등 앱 데이터 외 신호 */
export const useMeta = create<{ corrupted: boolean }>()(() => ({ corrupted: false }))

export function boot(today: string): AppState {
  // 부팅은 저장소에서 로드한 상태를 기준으로 한다 (스토어 초기화와 이중 로드가 되어도 무해).
  const { state, corrupted } = loadState()
  const next = bootState(state, today)
  useGame.setState(next)
  useMeta.setState({ corrupted })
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

export function recordSession(_minutes: number, _dateKey: string, questId?: string): void {
  update((s) => {
    const next: Partial<AppState> = { totalXp: s.totalXp + SESSION_XP }
    if (questId) {
      next.quests = s.quests.map((q) =>
        q.id === questId ? { ...q, accumulatedMinutes: (q.accumulatedMinutes ?? 0) + _minutes } : q,
      )
    }
    return next
  })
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
    // 현재 주 HP 유지 — 다음 주 롤오버 때 rolloverWeek가 pendingGoal을 적용한다.
    return { raid: { ...s.raid, pendingGoal: clamped } }
  })
}

export function exportBackup(): string {
  return exportJson(useGame.getState())
}

/** 현재 레벨 (파생값) */
export function currentLevel(state: AppState = useGame.getState()): number {
  return levelFor(state.totalXp)
}

/**
 * 날짜가 바뀌었으면(자정 경과, 백그라운드 탭) 부팅 처리를 다시 적용한다.
 * 이미 최신이면 아무 것도 하지 않는다.
 */
export function refreshIfNeeded(today: string): void {
  const s = useGame.getState()
  const stale =
    s.lastUsedDate !== today ||
    s.lastTodoReset !== today ||
    weekKeyOf(today) !== s.raid.weekKey
  if (stale) {
    boot(today)
  }
}
