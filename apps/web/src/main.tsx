import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { boot } from './adapters/actions'
import './styles.css'

// 부팅: 오늘 날짜 기준으로 스트릭·호감도, 주간 롤오버, 투두 리셋을 적용한다.
function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
boot(todayKey())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
