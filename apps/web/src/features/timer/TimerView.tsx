import { useEffect, useMemo, useRef, useState } from 'react'
import { useGame } from '../../adapters/game-hooks'
import { recordSession } from '../../adapters/actions'
import { PHASE_MINUTES, nextPhase, type Phase } from '@tomatohero/core'

const PHASE_LABEL = { work: '⚔️ 모험 중', shortBreak: '☕ 쉬는 중', longBreak: '🏨 오래 쉬는 중' } as const

function dateKeyOfNow(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** 벽시계 기준 남은 초 — 백그라운드 탭 스로틀링·수면/재개에도 정확하다. */
function remainingSeconds(deadlineMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000))
}

/** 타이머 탭 — 뽀모도로. 퀘스트를 고르고 시작하면 25분 몰입. */
export function TimerView() {
  const questsRaw = useGame((s) => s.quests)
  const quests = useMemo(() => questsRaw.map((q) => ({ id: q.id, title: q.title })), [questsRaw])
  const [phase, setPhase] = useState<Phase>('work')
  const [workSessions, setWorkSessions] = useState(0)
  const [remaining, setRemaining] = useState(PHASE_MINUTES.work * 60)
  const [running, setRunning] = useState(false)
  const [questId, setQuestId] = useState('')
  const deadlineRef = useRef<number>(0)

  useEffect(() => {
    if (!running) return
    const tick = () => setRemaining(remainingSeconds(deadlineRef.current, Date.now()))
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [running])

  const advance = (awardXp: boolean) => {
    if (phase === 'work') {
      const sessions = workSessions + 1
      setWorkSessions(sessions)
      if (awardXp) {
        // 세션 완료 시점의 dateKey로 기록 (자정 걸침 대비 — Review Focus 1)
        recordSession(PHASE_MINUTES.work, dateKeyOfNow(), questId || undefined)
      }
      setPhase(nextPhase('work', sessions))
    } else {
      setPhase('work')
    }
    const nxt = phase === 'work' ? nextPhase('work', workSessions + 1) : 'work'
    setRemaining(PHASE_MINUTES[nxt] * 60)
    setRunning(false)
  }

  // 자연 완료: 남은 시간이 0이 되면 자동으로 다음 페이즈. XP는 자연 완료에만 지급(I3).
  useEffect(() => {
    if (running && remaining <= 0) {
      advance(true)
    }
  }, [running, remaining]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    deadlineRef.current = Date.now() + remaining * 1000
    setRunning(true)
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
        {running ? (
          <button className="primary" onClick={() => setRunning(false)}>일시정지</button>
        ) : (
          <button className="primary" onClick={start}>시작</button>
        )}
        <button onClick={() => advance(false)} disabled={phase !== 'work'}>조기 종료 (XP 없음)</button>
        <button onClick={() => advance(false)}>스킵</button>
      </div>
      <p className="muted">집중 세션 1회 자연 완료 시 +2 XP. 4세션마다 긴 휴식(15분). 타이머는 벽시계 기준이라 백그라운드에서도 정확합니다.</p>
    </div>
  )
}
