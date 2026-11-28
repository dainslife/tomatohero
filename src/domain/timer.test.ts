import { describe, expect, it } from 'vitest'
import { nextPhase, PHASE_MINUTES } from './timer'

describe('PHASE_MINUTES', () => {
  it('work 25 / shortBreak 5 / longBreak 15', () => {
    expect(PHASE_MINUTES).toEqual({ work: 25, shortBreak: 5, longBreak: 15 })
  })
})

describe('nextPhase', () => {
  it('work 3회 후 → shortBreak', () => expect(nextPhase('work', 3)).toBe('shortBreak'))
  it('work 4회 후 → longBreak', () => expect(nextPhase('work', 4)).toBe('longBreak'))
  it('shortBreak 후 → work', () => expect(nextPhase('shortBreak', 4)).toBe('work'))
  it('longBreak 후 → work', () => expect(nextPhase('longBreak', 4)).toBe('work'))
})
