import { describe, expect, it } from 'vitest'
import {
  loadState,
  saveState,
  exportJson,
  defaultState,
  resetTodos,
  STORAGE_KEY,
  CORRUPT_BACKUP_KEY,
  type KeyValueStorage,
} from './storage'
import type { Todo } from '../domain/types'

const today = '2026-11-28'

/** 테스트용 인메모리 어댑터 (웹 localStorage 어댑터와 같은 포트) */
function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
  }
}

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
  it('저장한 상태를 그대로 읽어온다', () => {
    const storage = memoryStorage()
    const s = defaultState(today)
    s.totalXp = 42
    s.affection = -3
    saveState(s, storage)
    const { state, corrupted } = loadState(storage)
    expect(corrupted).toBe(false)
    expect(state.totalXp).toBe(42)
    expect(state.affection).toBe(-3)
  })

  it('깨진 JSON → corrupted 플래그와 함께 기본 상태', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, '{not json')
    const { state, corrupted } = loadState(storage)
    expect(corrupted).toBe(true)
    expect(state.lastUsedDate).toBe(today)
  })

  it('파손 시 원본 블롭을 백업 키에 보존한다', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, '{not json')
    loadState(storage)
    expect(storage.getItem(CORRUPT_BACKUP_KEY)).toBe('{not json')
  })

  it('필수 필드 누락 → corrupted 플래그와 함께 기본 상태', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({ totalXp: 1 }))
    const { state, corrupted } = loadState(storage)
    expect(corrupted).toBe(true)
    expect(state.quests.length).toBeGreaterThan(0)
  })

  it('raid가 빈 객체면 corrupted → 기본 상태 (부팅 크래시 방지)', () => {
    const storage = memoryStorage()
    const partial = defaultState(today)
    const broken = { ...partial, raid: {} as unknown }
    storage.setItem(STORAGE_KEY, JSON.stringify(broken))
    const { state, corrupted } = loadState(storage)
    expect(corrupted).toBe(true)
    expect(state.raid.weekKey).toBe('2026-11-23')
  })

  it('rush가 잘못된 형태면 corrupted → 기본 상태', () => {
    const storage = memoryStorage()
    const partial = defaultState(today)
    const broken = { ...partial, rush: { startDate: 42 } as unknown }
    storage.setItem(STORAGE_KEY, JSON.stringify(broken))
    const { corrupted } = loadState(storage)
    expect(corrupted).toBe(true)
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
