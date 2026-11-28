import { describe, expect, it, beforeEach } from 'vitest'
import { loadState, saveState, exportJson, defaultState, resetTodos } from './storage'
import type { Todo } from '../domain/types'

const today = '2026-11-28'

describe('defaultState', () => {
  it('오늘 날짜로 초기화된 기본 상태를 만든다', () => {
    const s = defaultState(today)
    expect(s.lastUsedDate).toBe(today)
    expect(s.lastTodoReset).toBe(today)
    // 기본 상태 생성 = 첫 방문
    expect(s.streak).toBe(1)
    expect(s.totalXp).toBe(0)
    expect(s.raid.weekKey).toBe('2026-11-23')
    expect(s.quests.length).toBeGreaterThan(0)
  })
})

describe('save/load round-trip', () => {
  beforeEach(() => localStorage.clear())

  it('저장한 상태를 그대로 읽어온다', () => {
    const s = defaultState(today)
    s.totalXp = 42
    s.affection = -3
    saveState(s)
    const { state, corrupted } = loadState()
    expect(corrupted).toBe(false)
    expect(state.totalXp).toBe(42)
    expect(state.affection).toBe(-3)
  })

  it('깨진 JSON → corrupted 플래그와 함께 기본 상태', () => {
    localStorage.setItem('tomatohero:v1', '{not json')
    const { state, corrupted } = loadState()
    expect(corrupted).toBe(true)
    expect(state.lastUsedDate).toBe(today)
  })

  it('필수 필드 누락 → corrupted 플래그와 함께 기본 상태', () => {
    localStorage.setItem('tomatohero:v1', JSON.stringify({ totalXp: 1 }))
    const { state, corrupted } = loadState()
    expect(corrupted).toBe(true)
    expect(state.quests.length).toBeGreaterThan(0)
  })
})

describe('exportJson', () => {
  it('백업용 JSON 문자열을 반환한다', () => {
    const s = defaultState(today)
    expect(JSON.parse(exportJson(s)).totalXp).toBe(0)
  })
})

describe('resetTodos', () => {
  it('미완료 투두만 아카이브로 이동하고 lastTodoReset을 갱신한다', () => {
    const done: Todo = { id: 'a', text: '끝낸 일', done: true, linkedQuestId: null, dateKey: '2026-11-27' }
    const open: Todo = { id: 'b', text: '끝내지 못한 일', done: false, linkedQuestId: 'q1', dateKey: '2026-11-27' }
    const result = resetTodos([done, open], '2026-11-27', today)
    expect(result.todos).toEqual([done])
    expect(result.archivedTodos).toEqual([open])
    expect(result.lastTodoReset).toBe(today)
  })

  it('오늘 이미 리셋했다면 아무 것도 하지 않는다', () => {
    const open: Todo = { id: 'b', text: '오늘의 일', done: false, linkedQuestId: null, dateKey: today }
    const result = resetTodos([open], today, today)
    expect(result.todos).toEqual([open])
    expect(result.archivedTodos).toEqual([])
  })
})
