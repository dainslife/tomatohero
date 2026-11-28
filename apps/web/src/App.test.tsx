import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, beforeEach } from 'vitest'
import App from './App'
import { boot } from './adapters/actions'

const today = '2026-11-28'

beforeEach(() => {
  window.localStorage.clear()
  boot(today) // 프로덕션 경로와 동일하게 boot 사용
})

describe('App tabs (모든 탭이 크래시 없이 렌더된다)', () => {
  it('퀘스트 탭', () => {
    render(<App />)
    expect(screen.getByText(/토마토 용사님/)).toBeTruthy()
  })

  it('투두 탭', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '투두' }))
    expect(screen.getByLabelText('오늘의 투두')).toBeTruthy()
  })

  it('러쉬 탭', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '러쉬' }))
    expect(screen.getByPlaceholderText('3일 안에 끝낼 작은 목표')).toBeTruthy()
  })

  it('타이머 탭', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '타이머' }))
    expect(screen.getByLabelText('남은 시간')).toBeTruthy()
  })

  it('레이드 탭', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '레이드' }))
    expect(screen.getByRole('progressbar')).toBeTruthy()
  })

  it('사이드킥이 호감도를 표시한다', () => {
    render(<App />)
    expect(screen.getByText(/호감도 1/)).toBeTruthy()
  })
})
