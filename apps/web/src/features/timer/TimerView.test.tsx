import { render, screen, fireEvent, act } from '@testing-library/react'
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { TimerView } from './TimerView'
import { gameStore } from '@tomatohero/core'
import { boot } from '../../adapters/actions'

const today = '2026-11-28'

beforeEach(() => {
  window.localStorage.clear()
  boot(today)
})

describe('TimerView', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('렌더 시 표시 시간은 25:00', () => {
    render(<TimerView />)
    expect(screen.getByLabelText('남은 시간').textContent).toBe('25:00')
  })

  it('자연 완료(25분 경과) 시 XP +2와 휴식 전환 — 벽시계 기준 (I3, I6)', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    render(<TimerView />)
    fireEvent.click(screen.getByRole('button', { name: '시작' }))
    act(() => {
      vi.advanceTimersByTime(25 * 60 * 1000)
    })
    expect(gameStore.getState().totalXp).toBe(2)
    expect(screen.getByText(/쉬는 중/)).toBeTruthy()
    expect(screen.getByLabelText('남은 시간').textContent).toBe('05:00')
  })

  it('시작 전 "조기 종료"는 XP를 주지 않는다 (I3)', () => {
    render(<TimerView />)
    fireEvent.click(screen.getByRole('button', { name: /조기 종료/ }))
    expect(gameStore.getState().totalXp).toBe(0)
  })
})
