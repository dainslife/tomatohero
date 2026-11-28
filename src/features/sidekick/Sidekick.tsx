import { useMemo } from 'react'
import { useGame } from '../../data/store'
import { moodFor, pickLine } from './dialogue'

function rngFor(seed: number): () => number {
  return () => seed
}

/** Sidekick 캐릭터 — 인사말, 호감도·스트릭 표시 */
export function Sidekick({ seed = 0.5 }: { seed?: number }) {
  const affection = useGame((s) => s.affection)
  const streak = useGame((s) => s.streak)
  const mood = useMemo(() => moodFor(affection), [affection])
  const line = useMemo(() => pickLine(mood, 'greet', rngFor(seed)), [mood, seed])

  const face = { positive: '🌟', encouraging: '🌱', displeased: '🥀', despair: '💧' }[mood]
  const moodLabel = {
    positive: '호감 만점',
    encouraging: '든든함',
    displeased: '서운함',
    despair: '절망',
  }[mood]

  return (
    <section className="sidekick" aria-label="사이드킥">
      <div className="sidekick-face" role="img" aria-label={moodLabel}>{face}</div>
      <div className="sidekick-text">
        <strong>사이드킥 (호감도 {affection} · 연속 {streak}일)</strong>
        <p>“{line}”</p>
      </div>
    </section>
  )
}
