import { render, screen } from '@testing-library/react'
import { describe, expect, it, beforeEach } from 'vitest'
import App from '../App'
import { useGame, boot } from '../data/store'

beforeEach(() => {
  localStorage.clear()
  useGame.setState(boot('2026-11-28'))
})

describe('App smoke', () => {
  it('사이드킥이 렌더되고 호감도를 표시한다', () => {
    render(<App />)
    expect(screen.getByText(/토마토 용사님/)).toBeTruthy()
    expect(screen.getByText(/호감도 1/)).toBeTruthy()
  })
})
