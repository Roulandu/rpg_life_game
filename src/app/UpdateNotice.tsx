import { useState } from 'react'
import { useGameStore } from '../store'

type Install = () => Promise<void>

export function UpdateNotice({ install }: { install: Install }) {
  const busy = useGameStore(s => s.busy)
  const [hidden, setHidden] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function update() {
    if (saving || busy) return
    setSaving(true)
    try {
      const state = useGameStore.getState()
      if (state.world && !(await state.saveNow())) {
        setError('保存失败，请检查存储空间后重试。')
        return
      }
      if (useGameStore.getState().saveId !== state.saveId) {
        setError('生涯已切换，请重新保存并更新。')
        return
      }
      await install()
      setHidden(true)
    } catch {
      setError('更新未完成，可以稍后重试。')
    } finally {
      setSaving(false)
    }
  }

  if (hidden) return null
  return (
    <aside className="fixed inset-x-3 top-[max(1rem,env(safe-area-inset-top))] z-50 mx-auto max-w-md rounded-xl border border-line bg-card p-4 shadow-xl" aria-label="版本更新">
      <p role="status" className="text-sm">{error || '新版本已就绪，更新时将重新打开游戏。'}</p>
      <div className="mt-2 flex gap-2">
        <button className="btn-primary" disabled={saving || busy} onClick={() => void update()}>保存并更新</button>
        <button className="btn-secondary" disabled={saving} onClick={() => setHidden(true)}>稍后</button>
      </div>
    </aside>
  )
}
