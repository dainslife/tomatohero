import { useEffect, useMemo, useState } from 'react'
import { Sidekick } from './features/sidekick/Sidekick'
import { QuestList } from './features/quests/QuestList'
import { TodoList } from './features/todos/TodoList'
import { RushPanel } from './features/rush/RushPanel'
import { TimerView } from './features/timer/TimerView'
import { BossRaid } from './features/raid/BossRaid'
import { BackupBar } from './ui/BackupBar'
import { useGame, useCorrupted } from './adapters/game-hooks'
import { localStorageAdapter } from './adapters/local-storage'
import { levelFor, xpForNextLevel, refreshIfNeeded } from '@tomatohero/core'

const TABS = ['퀘스트', '투두', '러쉬', '타이머', '레이드'] as const
type Tab = (typeof TABS)[number]

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function App() {
  const [tab, setTab] = useState<Tab>('퀘스트')
  const totalXp = useGame((s) => s.totalXp)
  const corrupted = useCorrupted()
  const level = levelFor(totalXp)
  const toNext = xpForNextLevel(totalXp)
  const seed = useMemo(() => new Date().getDate(), [])

  // 자정 경과·백그라운드 복귀 시 부팅 처리 재적용 (리뷰 권고 2)
  useEffect(() => {
    const check = () => refreshIfNeeded(todayKey(), localStorageAdapter)
    const interval = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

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
      {corrupted && (
        <div className="corrupt-notice" role="alert">
          저장 데이터가 손상되어 새로 시작합니다. 손상된 원본은 백업 키(tomatohero:v1:corrupt-backup)에 보존되어 있어요.
        </div>
      )}
      <Sidekick seed={seed / 31} />
      <nav className="tabs row">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      <section className="panel">
        {tab === '퀘스트' && <QuestList />}
        {tab === '투두' && <TodoList />}
        {tab === '러쉬' && <RushPanel />}
        {tab === '타이머' && <TimerView />}
        {tab === '레이드' && <BossRaid />}
      </section>
      <BackupBar />
    </main>
  )
}
