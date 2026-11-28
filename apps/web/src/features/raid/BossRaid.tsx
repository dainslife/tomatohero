import { useState } from 'react'
import { useGame } from '../../adapters/game-hooks'
import { setWeeklyGoal } from '../../adapters/actions'
import { bossMaxHp } from '@tomatohero/core'

/** 레이드 탭 — 주간 보스. 퀘스트·투두·러쉬 완료로 데미지가 쌓인다. */
export function BossRaid() {
  const raid = useGame((s) => s.raid)
  const maxHp = bossMaxHp(raid.weeklyGoal)
  const hpLeft = Math.max(0, maxHp - raid.bossDamage)
  const pct = Math.min(100, Math.round((raid.bossDamage / maxHp) * 100))
  const [goalDraft, setGoalDraft] = useState(String(raid.weeklyGoal))

  const applyGoal = () => {
    const n = Number(goalDraft)
    if (Number.isFinite(n) && n >= 1) setWeeklyGoal(n)
  }

  return (
    <div>
      <h3 style={{ margin: 0 }}>🐲 {raid.bossName}</h3>
      <p className="muted">
        {raid.weekKey} 주차 · 주간 목표: 퀘스트 {raid.weeklyGoal}개
        {raid.pendingGoal !== undefined && ` (다음 주부터 ${raid.pendingGoal})`}
      </p>
      <div className="meter" role="progressbar" aria-valuenow={raid.bossDamage} aria-valuemax={maxHp}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <p className="muted">HP {hpLeft}/{maxHp} — 데미지 {raid.bossDamage} ({pct}%)</p>
      <div className="row">
        <input
          type="number"
          min={1}
          value={goalDraft}
          onChange={(e) => setGoalDraft(e.target.value)}
          aria-label="주간 목표"
          style={{ maxWidth: 120 }}
        />
        <button onClick={applyGoal}>주간 목표 변경</button>
        <span className="muted">데미지: 퀘스트 4 · 연결 투두 2 · 투두 1 · 러쉬 8</span>
      </div>
      <h4>전주 전적</h4>
      {raid.history.length === 0 && <p className="muted">아직 기록된 전적이 없습니다.</p>}
      <ul>
        {raid.history.map((h) => (
          <li key={h.weekKey}>
            {h.weekKey} 주차 — {h.won ? '🏆 승리' : '💀 패배'}
          </li>
        ))}
      </ul>
    </div>
  )
}
