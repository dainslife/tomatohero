import { useMemo } from 'react'
import { Sidekick } from './features/sidekick/Sidekick'
import { useGame, currentLevel } from './data/store'
import { xpForNextLevel } from './domain/xp'

export default function App() {
  const totalXp = useGame((s) => s.totalXp)
  const level = currentLevel()
  const toNext = xpForNextLevel(totalXp)
  const seed = useMemo(() => new Date().getDate(), [])

  return (
    <main className="app">
      <header className="header">
        <h1>🍅 토마토 용사님</h1>
        <div className="stats">
          <span>Lv.{level}</span>
          <span>XP {totalXp}</span>
          <span className="muted">다음 레벨까지 {toNext}</span>
        </div>
      </header>
      <Sidekick seed={seed / 31} />
      {/* 탭: 퀘스트(T9) / 투두(T10) / 러쉬(T11) / 타이머(T12) / 레이드(T13) 순서로 확장 */}
    </main>
  )
}
