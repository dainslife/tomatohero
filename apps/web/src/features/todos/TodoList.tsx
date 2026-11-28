import { useState, useMemo } from 'react'
import { useGame } from '../../adapters/game-hooks'
import { addTodo, toggleTodo, deleteTodo } from '../../adapters/actions'
import type { Todo } from '../../domain/types'

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function TodoRow({ todo, quests }: { todo: Todo; quests: { id: string; title: string }[] }) {
  const linked = quests.find((q) => q.id === todo.linkedQuestId)
  return (
    <li>
      <input type="checkbox" checked={todo.done} onChange={() => toggleTodo(todo.id)} aria-label={`투두 ${todo.text}`} />
      <span style={{ textDecoration: todo.done ? 'line-through' : 'none' }}>{todo.text}</span>
      {linked && <span className="tag">퀘스트: {linked.title}</span>}
      <span className="spacer" />
      <button onClick={() => deleteTodo(todo.id)} aria-label={`삭제 ${todo.text}`}>✕</button>
    </li>
  )
}

/** 투두 탭 — 오늘의 데일리 투두. 퀘스트에 연결하면 레이드 기여가 커진다. */
export function TodoList() {
  const todos = useGame((s) => s.todos)
  const archived = useGame((s) => s.archivedTodos)
  const questsRaw = useGame((s) => s.quests)
  const quests = useMemo(() => questsRaw.map((q) => ({ id: q.id, title: q.title })), [questsRaw])
  const [text, setText] = useState('')
  const [questId, setQuestId] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    addTodo(text.trim(), questId || null, todayKey())
    setText('')
    setQuestId('')
  }

  return (
    <div>
      <ul aria-label="오늘의 투두">
        {todos.map((t) => (
          <TodoRow key={t.id} todo={t} quests={quests} />
        ))}
        {todos.length === 0 && <li className="muted">오늘의 투두가 없습니다.</li>}
      </ul>
      <form onSubmit={submit}>
        <input
          type="text"
          placeholder="오늘 할 일"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select value={questId} onChange={(e) => setQuestId(e.target.value)} aria-label="퀘스트 연결">
          <option value="">퀘스트 연결 안 함</option>
          {quests.map((q) => (
            <option key={q.id} value={q.id}>{q.title}</option>
          ))}
        </select>
        <button type="submit" className="primary">추가</button>
      </form>
      <p className="muted">미완료 투두는 매일 밤 아카이브로 넘어갑니다. (누적 {archived.length}건)</p>
    </div>
  )
}
