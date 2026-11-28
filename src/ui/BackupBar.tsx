import { useGame, exportBackup } from '../../data/store'

/** 백업 바 — 현재 상태를 JSON으로 내려받는다. localStorage는 기기에만 있으므로 유실 대비. */
export function BackupBar() {
  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tomatohero-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="row">
      <span className="muted">데이터는 이 기기(localStorage)에만 저장됩니다.</span>
      <span className="spacer" />
      <button onClick={download}>백업 내려받기</button>
    </div>
  )
}
