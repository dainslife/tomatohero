import { useState } from 'react'
import { useGame } from '../../adapters/game-hooks'
import { startRush, checkRush } from '../../adapters/actions'

function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** 러쉬 탭 — 3일 과제. 3일 모두 체크하면 완료 보너스(+20 XP)와 레이드 데미지. */
export function RushPanel() {
  const rush = useGame((s) => s.rush)
  const [title, setTitle] = useState('')
  const today = todayKey()

  if (!rush) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          startRush(title.trim(), today)
          setTitle('')
        }}
      >
        <input
          type="text"
          placeholder="3일 안에 끝낼 작은 목표"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" className="primary">러쉬 시작</button>
      </form>
    )
  }

  const days = [rush.startDate, addDays(rush.startDate, 1), addDays(rush.startDate, 2)]
  const dayLabels = ['D-1', 'D-2', 'D-3']
  const doneCount = Object.values(rush.progress).filter(Boolean).length

  return (
    <div>
      <h3 style={{ margin: 0 }}>⚡ {rush.title}</h3>
      <p className="muted">시작일 {rush.startDate} · {doneCount}/3일 달성</p>
      <ul aria-label="러쉬 진행">
        {days.map((day, i) => (
          <li key={day}>
            <input
              type="checkbox"
              checked={Boolean(rush.progress[day])}
              onChange={() => checkRush(day, today)}
              aria-label={`러쉬 ${dayLabels[i]} (${day})`}
            />
            <span>{dayLabels[i]} — {day}</span>
          </li>
        ))}
      </ul>
      <p className="muted">3일을 모두 채우면 +20 XP와 레이드 대미지!</p>
    </div>
  )
}
