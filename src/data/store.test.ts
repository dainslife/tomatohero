import { describe, expect, it, beforeEach } from 'vitest'
import { useGame, useMeta, boot, completeQuest, toggleTodo, addTodo, recordSession, rolloverIfNeeded, bootState, refreshIfNeeded, addQuest } from './store'
import { saveState, defaultState } from './storage'

const today = '2026-11-28'

beforeEach(() => {
  localStorage.clear()
})

// 프로덕션 경로(main.tsx와 동일): boot()가 스토어에 직접 적용되어야 한다.
describe('boot (production path)', () => {
  it('boot만 호출해도 스토어에 streak/호감도가 반영된다 (어제 사용자 +1)', () => {
    const yesterday = '2026-11-27'
    saveState({ ...defaultState(yesterday), streak: 5, affection: 5, lastUsedDate: yesterday })
    boot(today)
    expect(useGame.getState().streak).toBe(6)
    expect(useGame.getState().affection).toBe(6)
  })

  it('부팅 후 첫 액션이 부팅 성과를 지우지 않는다', () => {
    const yesterday = '2026-11-27'
    saveState({ ...defaultState(yesterday), streak: 5, affection: 5, lastUsedDate: yesterday })
    boot(today)
    completeQuest(useGame.getState().quests[0].id)
    // localStorage에서 다시 읽어도 streak 6이 유지된다
    const saved = JSON.parse(localStorage.getItem('tomatohero:v1')!) as { streak: number }
    expect(saved.streak).toBe(6)
  })

  it('부팅 시 주간 롤오버와 투두 리셋이 스토어에 적용된다', () => {
    const lastWeekMonday = '2026-11-16'
    saveState({
      ...defaultState('2026-11-16'),
      streak: 2,
      affection: 2,
      lastUsedDate: '2026-11-17',
      lastTodoReset: '2026-11-17',
      todos: [{ id: 't1', text: '끝내지 못한 일', done: false, linkedQuestId: null, dateKey: '2026-11-17' }],
    })
    boot(today)
    const s = useGame.getState()
    expect(s.raid.weekKey).toBe('2026-11-23')
    expect(s.raid.history).toEqual([{ weekKey: lastWeekMonday, won: false }])
    expect(s.todos).toEqual([])
    expect(s.archivedTodos).toHaveLength(1)
    expect(s.lastTodoReset).toBe(today)
  })

  it('저장 데이터가 파손되면 corrupted 플래그가 UI 스토어에 올라온다', () => {
    localStorage.setItem('tomatohero:v1', '{not json')
    boot(today)
    expect(useMeta.getState().corrupted).toBe(true)
  })

  it('정상 데이터면 corrupted 플래그가 false다', () => {
    saveState(defaultState(today))
    boot(today)
    expect(useMeta.getState().corrupted).toBe(false)
  })
})

describe('bootState (순수 함수)', () => {
  it('같은 날 재부팅: 무변화', () => {
    const s = defaultState(today)
    expect(bootState(s, today)).toEqual(s)
  })
})

describe('completeQuest', () => {
  beforeEach(() => {
    boot(today)
  })
  it('퀘스트 완료 시 XP와 레이드 데미지가 올라간다', () => {
    const quest = useGame.getState().quests[0] // 프리셋 '공부하기': 25분, 태그 1개
    const xpBefore = useGame.getState().totalXp
    const dmgBefore = useGame.getState().raid.bossDamage
    completeQuest(quest.id)
    const s = useGame.getState()
    expect(s.totalXp).toBe(xpBefore + 6) // questXp(25, 1) = round(5 × 1.1) = 6
    expect(s.raid.bossDamage).toBe(dmgBefore + 4)
    expect(s.quests.find((q) => q.id === quest.id)).toBeUndefined()
  })
})

describe('toggleTodo', () => {
  beforeEach(() => {
    boot(today)
  })
  it('미연결 투두 체크 → 레이드 데미지 1', () => {
    addTodo('할 일', null, today)
    const todo = useGame.getState().todos[0]
    const dmgBefore = useGame.getState().raid.bossDamage
    toggleTodo(todo.id)
    expect(useGame.getState().raid.bossDamage).toBe(dmgBefore + 1)
  })
})

describe('recordSession', () => {
  beforeEach(() => {
    boot(today)
  })
  it('세션 완료 → XP +2', () => {
    const xpBefore = useGame.getState().totalXp
    recordSession(25, today)
    expect(useGame.getState().totalXp).toBe(xpBefore + 2)
  })
})

describe('rolloverIfNeeded', () => {
  it('다음 주로 넘어가면 이전 주 결과를 기록한다', () => {
    const s = boot(today)
    const nextWeek = rolloverIfNeeded(s, '2026-11-30')
    expect(nextWeek.raid.history).toEqual([
      { weekKey: s.raid.weekKey, won: false },
    ])
    expect(nextWeek.raid.weekKey).toBe('2026-11-30')
  })
})

describe('preset 재시드 (I5)', () => {
  it('프리셋 퀘스트를 모두 완료해 다음 날 부팅하면 다시 채워진다 (일일 반복 가능)', () => {
    boot(today)
    for (const q of useGame.getState().quests.filter((q) => q.kind === 'preset')) {
      completeQuest(q.id)
    }
    expect(useGame.getState().quests.some((q) => q.kind === 'preset')).toBe(false)
    // 다음 날 부팅
    boot('2026-11-29')
    const reseeded = useGame.getState().quests.filter((q) => q.kind === 'preset')
    expect(reseeded).toHaveLength(5)
  })

  it('커스텀 퀘스트는 재시드되지 않는다 (일회성)', () => {
    boot(today)
    addQuest({ title: '내 퀘스트', description: '', minutes: 15, tags: [] })
    const custom = useGame.getState().quests.find((q) => q.kind === 'custom')!
    completeQuest(custom.id)
    boot('2026-11-29')
    expect(useGame.getState().quests.some((q) => q.id === custom.id)).toBe(false)
  })
})

describe('세션 시간 누적 (I4)', () => {
  it('recordSession에 퀘스트를 연결하면 그 퀘스트에 시간이 누적된다', () => {
    boot(today)
    addQuest({ title: '수학 공부', description: '', minutes: 25, tags: ['학습'] })
    const quest = useGame.getState().quests.find((q) => q.title === '수학 공부')!
    recordSession(25, today, quest.id)
    recordSession(25, today, quest.id)
    expect(useGame.getState().quests.find((q) => q.id === quest.id)?.accumulatedMinutes).toBe(50)
  })
})

describe('날짜 변경 리프레시', () => {
  it('이미 최신이면 아무 것도 하지 않는다', () => {
    boot(today)
    const before = useGame.getState()
    refreshIfNeeded(today)
    expect(useGame.getState()).toEqual(before)
  })

  it('자정이 지났으면(어제 데이터) 부팅 처리를 다시 적용한다', () => {
    // 밤새 켜져 있던 탭: 메모리와 저장소 모두 어제 상태
    const stale = {
      ...defaultState('2026-11-27'),
      streak: 3,
      affection: 3,
      lastUsedDate: '2026-11-27',
      lastTodoReset: '2026-11-27',
      todos: [{ id: 't9', text: '어제 할 일', done: false, linkedQuestId: null, dateKey: '2026-11-27' }],
    }
    saveState(stale)
    useGame.setState(stale)
    refreshIfNeeded(today)
    const s = useGame.getState()
    expect(s.streak).toBe(4)
    expect(s.todos).toEqual([])
    expect(s.archivedTodos.some((t) => t.id === 't9')).toBe(true)
  })
})
