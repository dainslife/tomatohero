import { describe, expect, it } from 'vitest'
import { questXp, levelFor, xpForNextLevel, SESSION_XP, RUSH_BONUS } from './xp'

describe('questXp', () => {
  it('25분 무태그 = 5 XP', () => expect(questXp(25, 0)).toBe(5))
  it('7분 무태그 = 2 XP (올림)', () => expect(questXp(7, 0)).toBe(2))
  it('25분 태그 2개 = 6 XP (5 × 1.1 = 5.5 반올림)', () => expect(questXp(25, 2)).toBe(6))
  it('0분 = 0 XP', () => expect(questXp(0, 0)).toBe(0))
})

describe('levelFor / xpForNextLevel', () => {
  it('0 XP → 레벨 1', () => expect(levelFor(0)).toBe(1))
  it('100 XP → 레벨 2 (1→2 필요 100)', () => expect(levelFor(100)).toBe(2))
  it('300 XP → 레벨 3 (누적 100+200)', () => expect(levelFor(300)).toBe(3))
  it('99 XP → 레벨 1', () => expect(levelFor(99)).toBe(1))
  it('0 XP에서 다음 레벨까지 100', () => expect(xpForNextLevel(0)).toBe(100))
  it('100 XP(레벨2)에서 다음 레벨까지 200', () => expect(xpForNextLevel(100)).toBe(200))
})

describe('상수', () => {
  it('세션 XP = 2', () => expect(SESSION_XP).toBe(2))
  it('러쉬 보너스 = 20', () => expect(RUSH_BONUS).toBe(20))
})
