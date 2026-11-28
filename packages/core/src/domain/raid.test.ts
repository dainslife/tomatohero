import { describe, expect, it } from 'vitest'
import {
  weekKeyOf,
  newRaid,
  applyDamage,
  bossMaxHp,
  rolloverWeek,
  BOSS_NAMES,
} from './raid'

describe('weekKeyOf', () => {
  it('토요일 2026-11-28 → 해당 주 월요일 2026-11-23', () => {
    expect(weekKeyOf('2026-11-28')).toBe('2026-11-23')
  })
  it('월요일은 그대로', () => {
    expect(weekKeyOf('2026-11-23')).toBe('2026-11-23')
  })
  it('일요일 2026-11-29 → 같은 주 월요일 2026-11-23', () => {
    expect(weekKeyOf('2026-11-29')).toBe('2026-11-23')
  })
  it('다음 주 월요일 2026-11-30 → 2026-11-30', () => {
    expect(weekKeyOf('2026-11-30')).toBe('2026-11-30')
  })
})

describe('bossMaxHp', () => {
  it('주간목표 15 → HP 90', () => expect(bossMaxHp(15)).toBe(90))
})

describe('newRaid', () => {
  it('같은 weekKey에는 항상 같은 보스 이름', () => {
    expect(newRaid('2026-11-23', 15).bossName).toBe(newRaid('2026-11-23', 15).bossName)
  })
  it('보스 이름은 목록에서 나오고 데미지는 0', () => {
    const raid = newRaid('2026-11-23', 15)
    expect(BOSS_NAMES).toContain(raid.bossName)
    expect(raid.bossDamage).toBe(0)
    expect(raid.weekKey).toBe('2026-11-23')
    expect(raid.weeklyGoal).toBe(15)
    expect(raid.history).toEqual([])
  })
})

describe('applyDamage', () => {
  const raid = newRaid('2026-11-23', 15)
  it('quest 데미지 4', () => {
    expect(applyDamage(raid, 'quest').bossDamage).toBe(4)
  })
  it('linkedTodo 데미지 2', () => {
    expect(applyDamage(raid, 'linkedTodo').bossDamage).toBe(2)
  })
  it('todo 데미지 1', () => {
    expect(applyDamage(raid, 'todo').bossDamage).toBe(1)
  })
  it('rush 데미지 8', () => {
    expect(applyDamage(raid, 'rush').bossDamage).toBe(8)
  })
  it('HP 상한 클램프: 90 넘는 데미지 미반영', () => {
    let r = raid
    for (let i = 0; i < 30; i++) r = applyDamage(r, 'quest') // 30×4 = 120 > 90
    expect(r.bossDamage).toBe(bossMaxHp(r.weeklyGoal))
  })
})

describe('rolloverWeek', () => {
  it('HP 만달 시 승리 기록 후 새 주 초기화', () => {
    let r = newRaid('2026-11-23', 15)
    for (let i = 0; i < 23; i++) r = applyDamage(r, 'quest') // 23×4 = 92 → 클램프 90
    const next = rolloverWeek(r, '2026-11-30')
    expect(next.history).toEqual([{ weekKey: '2026-11-23', won: true }])
    expect(next.weekKey).toBe('2026-11-30')
    expect(next.bossDamage).toBe(0)
    expect(next.weeklyGoal).toBe(15)
    expect(next.bossName).toBe(newRaid('2026-11-30', 15).bossName)
  })
  it('HP 미달 시 패배 기록', () => {
    const r = applyDamage(newRaid('2026-11-23', 15), 'quest')
    expect(rolloverWeek(r, '2026-11-30').history).toEqual([
      { weekKey: '2026-11-23', won: false },
    ])
  })
  it('보류된 목표 변경은 다음 주 롤오버 때 적용된다', () => {
    const r = { ...newRaid('2026-11-23', 15), pendingGoal: 10 }
    const next = rolloverWeek(r, '2026-11-30')
    expect(next.weeklyGoal).toBe(10)
    expect(next.pendingGoal).toBeUndefined()
    // 현재 주의 목표는 유지
    expect(r.weeklyGoal).toBe(15)
  })
})
