import { useMemo, useState } from 'react'
import { Sidekick } from './features/sidekick/Sidekick'
import { QuestList } from './features/quests/QuestList'
import { TodoList } from './features/todos/TodoList'
import { RushPanel } from './features/rush/RushPanel'
import { TimerView } from './features/timer/TimerView'
import { BossRaid } from './features/raid/BossRaid'
import { BackupBar } from './ui/BackupBar'
import { useGame, currentLevel } from './data/store'
import { xpForNextLevel } from './domain/xp'

const TABS = ['퀘스트', '투두', '러쉬', '타이머', '레이드'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  const [tab, setTab] = useState<Tab>('퀘스트')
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
