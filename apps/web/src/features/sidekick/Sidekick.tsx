import { useMemo } from 'react'
import { useGame } from '../../adapters/game-hooks'
import { defaultSidekick, moodFor, pickLine } from '@tomatohero/core'

function rngFor(seed: number): () => number {
  return () => seed
}

/** 사이드킥 캐릭터 — 프로필(사이) + 인사말 + 호감도·스트릭 표시 */
export function Sidekick({ seed = 0.5 }: { seed?: number }) {
  const affection = useGame((s) => s.affection)
  const streak = useGame((s) => s.streak)
  const profile = defaultSidekick()
  const mood = useMemo(() => moodFor(affection), [affection])
  const line = useMemo(() => pickLine(mood, 'greet', rngFor(seed)), [mood, seed])

  const face = profile.moodFace[mood]
  const moodLabel = profile.moodLabel[mood]

  return (
    <section className="sidekick" aria-label="사이드킥">
      <div className="sidekick-face" role="img" aria-label={moodLabel}>{face}</div>
      <div className="sidekick-text">
        <strong>
          {profile.name} <span className="muted">({profile.appearance.hair} · {profile.appearance.outfit})</span>
          {' — '}호감도 {affection} · 연속 {streak}일
        </strong>
        <p>“{line}”</p>
      </div>
    </section>
  )
}
