import { describe, expect, it } from 'vitest'
import { moodFor, pickLine } from './dialogue'

describe('moodFor', () => {
  it('호감도 3 → positive', () => expect(moodFor(3)).toBe('positive'))
  it('호감도 2 → encouraging', () => expect(moodFor(2)).toBe('encouraging'))
  it('호감도 1 → encouraging', () => expect(moodFor(1)).toBe('encouraging'))
  it('호감도 0 → displeased', () => expect(moodFor(0)).toBe('displeased'))
  it('호감도 -3 → displeased', () => expect(moodFor(-3)).toBe('displeased'))
  it('호감도 -4 → despair', () => expect(moodFor(-4)).toBe('despair'))
})

describe('pickLine', () => {
  it('rng 고정 시 항상 같은 대사', () => {
    const a = pickLine('positive', 'greet', () => 0)
    const b = pickLine('positive', 'greet', () => 0)
    expect(a).toBe(b)
  })
  it('rng 1에 가까우면 풀의 마지막 대사', () => {
    const pool = pickLine('positive', 'greet', () => 0)
    const last = pickLine('positive', 'greet', () => 0.999999)
    expect(last).not.toBe(pool)
  })
  it('mood별로 대사 풀이 다르다', () => {
    const positive = pickLine('positive', 'greet', () => 0)
    const despair = pickLine('despair', 'greet', () => 0)
    expect(positive).not.toBe(despair)
  })
})
