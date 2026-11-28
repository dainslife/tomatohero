import { useEffect, useRef, useState } from 'react'
import { useGame, recordSession } from '../../data/store'
import { PHASE_MINUTES, nextPhase, type Phase } from '../../domain/timer'

const PHASE_LABEL = { work: '⚔️ 모험 중', shortBreak: '☕ 쉬는 중', longBreak: '🏨 오래 쉬는 중' } as const

function dateKeyOfNow(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** 타이머 탭 — 뽀모도로. 퀘스트를 고르고 시작하면 25분 몰입. */
export function TimerView() {
  const quests = useGame((s) => s.quests.map((q) => ({ id: q.id, title: q.title })))
  const [phase, setPhase] = useState<Phase>('work')
  const [workSessions, setWorkSessions] = useState(0)
  const [remaining, setRemaining] = useState(PHASE_MINUTES.work * 60)
  const [running, setRunning] = useState(false)
  const [questId, setQuestId] = useState('')
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!running) return
    timerRef.current = setInterval(() => setRemaining((r) => r - 1), 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [running])

  const finishPhase = () => {
    let nxt: Phase
    if (phase === 'work') {
      // 세션 완료 시점의 dateKey로 기록 (자정 걸침 대비 — Review Focus 1)
      recordSession(PHASE_MINUTES.work, dateKeyOfNow())
      const sessions = workSessions + 1
      setWorkSessions(sessions)
      nxt = nextPhase('work', sessions)
    } else {
      nxt = 'work'
    }
    setPhase(nxt)
    setRemaining(PHASE_MINUTES[nxt] * 60)
    setRunning(false)
  }

  const skip = () => {
    setPhase((p) => (p === 'work' ? 'shortBreak' : 'work'))
    setRemaining(PHASE_MINUTES[phase === 'work' ? 'shortBreak' : 'work'] * 60)
    setRunning(false)
  }

  const minutes = Math.floor(Math.max(0, remaining) / 60)
  const seconds = Math.max(0, remaining) % 60

  return (
    <div>
      <div className="row">
        <select value={questId} onChange={(e) => setQuestId(e.target.value)} aria-label="퀘스트 선택">
          <option value="">퀘스트 없이 모험</option>
          {quests.map((q) => (
            <option key={q.id} value={q.id}>{q.title}</option>
          ))}
        </select>
        <span className="muted">{PHASE_LABEL[phase]} · 누적 {workSessions}세션</span>
      </div>
      <div className="timer-display" aria-label="남은 시간">
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </div>
      <div className="row">
        <button className="primary" onClick={() => setRunning((r) => !r)}>
          {running ? '일시정지' : '시작'}
        </button>
        <button onClick={finishPhase} disabled={phase !== 'work'}>세션 종료</button>
        <button onClick={skip}>스킵</button>
      </div>
      <p className="muted">집중 세션 1회 완료 시 +2 XP. 4세션마다 긴 휴식(15분).</p>
    </div>
  )
}
