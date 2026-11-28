import { useState } from 'react'
import { useGame } from '../../adapters/game-hooks'
import { completeQuest, addQuest } from '../../adapters/actions'
import { questXp } from '@tomatohero/core'
import type { Quest } from '@tomatohero/core'

function QuestRow({ quest }: { quest: Quest }) {
  const xp = questXp(quest.minutes, quest.tags.length)
  return (
    <li>
      <span className="row">
        <strong>{quest.title}</strong>
        {quest.tags.map((t) => (
          <span key={t} className="tag">#{t}</span>
        ))}
        <span className="muted">{quest.minutes}분 · XP {xp}</span>
      </span>
      <span className="spacer" />
      <button className="primary" onClick={() => completeQuest(quest.id, localStorageAdapter)}>완료</button>
    </li>
  )
}

/** 퀘스트 탭 — 프리셋/사용자 정의 퀘스트 목록과 생성 폼 */
export function QuestList() {
  const quests = useGame((s) => s.quests)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [minutes, setMinutes] = useState(25)
  const [tags, setTags] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addQuest({
      title: title.trim(),
      description: description.trim(),
      minutes: Math.max(5, minutes),
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    })
    setTitle('')
    setDescription('')
    setTags('')
  }

  return (
    <div>
      <ul aria-label="퀘스트 목록">
        {quests.map((q) => (
          <QuestRow key={q.id} quest={q} />
        ))}
      </ul>
      <form onSubmit={submit}>
        <input
          type="text"
          placeholder="새 퀘스트 (자연어로 자유롭게)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="text"
          placeholder="설명 (선택)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          type="number"
          min={5}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          aria-label="시간(분)"
        />
        <input
          type="text"
          placeholder="태그 (쉼표 구분 · 태그 있으면 XP +10%)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          aria-label="태그"
        />
        <button type="submit" className="primary">추가</button>
      </form>
      <p className="muted">태그를 붙인 퀘스트는 XP가 10% 더 얹힙니다. 태그는 세계 기록소의 분류 자료가 됩니다.</p>
    </div>
  )
}
