import { describe, expect, it } from 'vitest'
import {
  gameStore,
  metaStore,
  boot,
  completeQuest,
  toggleTodo,
  addTodo,
  addQuest,
  recordSession,
  rolloverIfNeeded,
  bootState,
  refreshIfNeeded,
} from './store'
import { saveState, defaultState, type KeyValueStorage } from '../storage/storage'

const today = '2026-11-28'
function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
  }
}

// 프로덕션 경로(main.tsx와 동일): boot()가 스토어에 직접 적용되어야 한다.
describe('boot (production path)', () => {
  it('boot만 호출해도 스토어에 streak/호감도가 반영된다 (어제 사용자 +1)', () => {
    const yesterday = '2026-11-27'
    const s = memoryStorage()
    saveState({ ...defaultState(yesterday), streak: 5, affection: 5, lastUsedDate: yesterday }, s)
    boot(today, s)
    expect(gameStore.getState().streak).toBe(6)
    expect(gameStore.getState().affection).toBe(6)
  })

  it('부팅 후 첫 액션이 부팅 성과를 지우지 않는다', () => {
    const yesterday = '2026-11-27'
    const s = memoryStorage()
    saveState({ ...defaultState(yesterday), streak: 5, affection: 5, lastUsedDate: yesterday }, s)
    boot(today, s)
    completeQuest(gameStore.getState().quests[0].id, s)
    // 저장소에서 다시 읽어도 streak 6이 유지된다
    const saved = JSON.parse(s.getItem('tomatohero:v1')!) as { streak: number }
    expect(saved.streak).toBe(6)
  })

  it('부팅 시 주간 롤오버와 투두 리셋이 스토어에 적용된다', () => {
    const lastWeekMonday = '2026-11-16'
    const s = memoryStorage()
    saveState(
      {
        ...defaultState('2026-11-16'),
        streak: 2,
        affection: 2,
        lastUsedDate: '2026-11-17',
        lastTodoReset: '2026-11-17',
        todos: [{ id: 't1', text: '끝내지 못한 일', done: false, linkedQuestId: null, dateKey: '2026-11-17' }],
      },
      s,
    )
    boot(today, s)
    const gs = gameStore.getState()
    expect(gs.raid.weekKey).toBe('2026-11-23')
    expect(gs.raid.history).toEqual([{ weekKey: lastWeekMonday, won: false }])
    expect(gs.todos).toEqual([])
    expect(gs.archivedTodos).toHaveLength(1)
    expect(gs.lastTodoReset).toBe(today)
  })

  it('저장 데이터가 파손되면 corrupted 플래그가 메타 스토어에 올라온다', () => {
    const s = memoryStorage()
    s.setItem('tomatohero:v1', '{not json')
    boot(today, s)
    expect(metaStore.getState().corrupted).toBe(true)
  })

  it('정상 데이터면 corrupted 플래그가 false다', () => {
    const s = memoryStorage()
    saveState(defaultState(today), s)
    boot(today, s)
    expect(metaStore.getState().corrupted).toBe(false)
  })
})

describe('bootState (순수 함수)', () => {
  it('같은 날 재부팅: 무변화', () => {
    const s = defaultState(today)
    expect(bootState(s, today)).toEqual(s)
  })
})

describe('completeQuest', () => {
  it('퀘스트 완료 시 XP와 레이드 데미지가 올라간다', () => {
    const s = memoryStorage()
    boot(today, s)
    const quest = gameStore.getState().quests[0] // 프리셋 '공부하기': 25분, 태그 1개
    const xpBefore = gameStore.getState().totalXp
    const dmgBefore = gameStore.getState().raid.bossDamage
    completeQuest(quest.id, s)
    const gs = gameStore.getState()
    expect(gs.totalXp).toBe(xpBefore + 6) // questXp(25, 1) = round(5 × 1.1) = 6
    expect(gs.raid.bossDamage).toBe(dmgBefore + 4)
    expect(gs.quests.find((q) => q.id === quest.id)).toBeUndefined()
  })
})

describe('toggleTodo', () => {
  it('미연결 투두 체크 → 레이드 데미지 1', () => {
    const s = memoryStorage()
    boot(today, s)
    addTodo('할 일', null, today, s)
    const todo = gameStore.getState().todos[0]
    const dmgBefore = gameStore.getState().raid.bossDamage
    toggleTodo(todo.id, s)
    expect(gameStore.getState().raid.bossDamage).toBe(dmgBefore + 1)
  })
})

describe('recordSession', () => {
  it('세션 완료 → XP +2', () => {
    const s = memoryStorage()
    boot(today, s)
    const xpBefore = gameStore.getState().totalXp
    recordSession(25, today, s)
    expect(gameStore.getState().totalXp).toBe(xpBefore + 2)
  })

  it('recordSession에 퀘스트를 연결하면 그 퀘스트에 시간이 누적된다', () => {
    const s = memoryStorage()
    boot(today, s)
    addQuest({ title: '수학 공부', description: '', minutes: 25, tags: ['학습'] }, s)
    const quest = gameStore.getState().quests.find((q) => q.title === '수학 공부')!
    recordSession(25, today, s, quest.id)
    recordSession(25, today, s, quest.id)
    expect(gameStore.getState().quests.find((q) => q.id === quest.id)?.accumulatedMinutes).toBe(50)
  })
})

describe('rolloverIfNeeded', () => {
  it('다음 주로 넘어가면 이전 주 결과를 기록한다', () => {
    const s = boot(today, memoryStorage())
    const nextWeek = rolloverIfNeeded(s, '2026-11-30')
    expect(nextWeek.raid.history).toEqual([
      { weekKey: s.raid.weekKey, won: false },
    ])
    expect(nextWeek.raid.weekKey).toBe('2026-11-30')
  })
})

describe('preset 재시드', () => {
  it('프리셋 퀘스트를 모두 완료해 다음 날 부팅하면 다시 채워진다 (일일 반복 가능)', () => {
    const s = memoryStorage()
    boot(today, s)
    for (const q of gameStore.getState().quests.filter((q) => q.kind === 'preset')) {
      completeQuest(q.id, s)
    }
    expect(gameStore.getState().quests.some((q) => q.kind === 'preset')).toBe(false)
    // 다음 날 부팅
    boot('2026-11-29', s)
    const reseeded = gameStore.getState().quests.filter((q) => q.kind === 'preset')
    expect(reseeded).toHaveLength(5)
  })

  it('커스텀 퀘스트는 재시드되지 않는다 (일회성)', () => {
    const s = memoryStorage()
    boot(today, s)
    addQuest({ title: '내 퀘스트', description: '', minutes: 15, tags: [] }, s)
    const custom = gameStore.getState().quests.find((q) => q.kind === 'custom')!
    completeQuest(custom.id, s)
    boot('2026-11-29', s)
    expect(gameStore.getState().quests.some((q) => q.id === custom.id)).toBe(false)
  })
})

describe('날짜 변경 리프레시', () => {
  it('이미 최신이면 아무 것도 하지 않는다', () => {
    const s = memoryStorage()
    boot(today, s)
    const before = gameStore.getState()
    refreshIfNeeded(today, s)
    expect(gameStore.getState()).toEqual(before)
  })

  it('자정이 지났으면(어제 데이터) 부팅 처리를 다시 적용한다', () => {
    // 밤새 켜져 있던 탭: 메모리와 저장소 모두 어제 상태
    const s = memoryStorage()
    const stale = {
      ...defaultState('2026-11-27'),
      streak: 3,
      affection: 3,
      lastUsedDate: '2026-11-27',
      lastTodoReset: '2026-11-27',
      todos: [{ id: 't9', text: '어제 할 일', done: false, linkedQuestId: null, dateKey: '2026-11-27' }],
    }
    saveState(stale, s)
    gameStore.setState(stale)
    refreshIfNeeded(today, s)
    const gs = gameStore.getState()
    expect(gs.streak).toBe(4)
    expect(gs.todos).toEqual([])
    expect(gs.archivedTodos.some((t) => t.id === 't9')).toBe(true)
  })
})
