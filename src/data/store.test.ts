import { describe, expect, it, beforeEach } from 'vitest'
import { useGame, boot, completeQuest, toggleTodo, addTodo, recordSession, rolloverIfNeeded } from './store'

const today = '2026-11-28'

beforeEach(() => {
  localStorage.clear()
  useGame.setState(boot(today))
})

describe('boot', () => {
  it('오늘 부팅하면 streak과 호감도가 1 올라간다 (첫 사용 streak 0→1)', () => {
    const s = useGame.getState()
    expect(s.streak).toBe(1)
    expect(s.affection).toBe(1)
    expect(s.lastUsedDate).toBe(today)
  })
})

describe('completeQuest', () => {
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
  it('미연결 투두 체크 → 레이드 데미지 1', () => {
    addTodo('할 일', null, today)
    const todo = useGame.getState().todos[0]
    const dmgBefore = useGame.getState().raid.bossDamage
    toggleTodo(todo.id)
    expect(useGame.getState().raid.bossDamage).toBe(dmgBefore + 1)
  })
})

describe('recordSession', () => {
  it('세션 완료 → XP +2', () => {
    const xpBefore = useGame.getState().totalXp
    recordSession(25, today)
    expect(useGame.getState().totalXp).toBe(xpBefore + 2)
  })
})

describe('rolloverIfNeeded', () => {
  it('다음 주로 넘어가면 이전 주 결과를 기록한다', () => {
    const s = useGame.getState()
    const nextWeek = rolloverIfNeeded(s, '2026-11-30')
    expect(nextWeek.raid.history).toEqual([
      { weekKey: s.raid.weekKey, won: false },
    ])
    expect(nextWeek.raid.weekKey).toBe('2026-11-30')
  })
})
