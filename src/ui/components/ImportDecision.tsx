import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SaveSummary } from '../../domain'
import { formatDayLabel, formatSeasonLabel } from '../../lib'
import { useGameStore } from '../../store'
import { Modal } from './Modal'

interface Conflict {
  local: SaveSummary
  incoming: SaveSummary
  text: string
}

function SavePreview({ label, save }: { label: string; save: SaveSummary }) {
  return (
    <div className="rounded-xl border border-line-soft p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold">{save.playerName} · {save.clubName}</p>
      <p className="mt-1 text-xs text-muted">
        {formatSeasonLabel(save.season)} · {formatDayLabel(save.season, save.week, save.day)}
      </p>
    </div>
  )
}

export function useImportDecision() {
  const [pending, setPending] = useState<Conflict | null>(null)
  const navigate = useNavigate()
  const busy = useGameStore(state => state.busy)

  async function importFile(file: File) {
    const store = useGameStore.getState()
    try {
      const text = await file.text()
      const conflict = await store.previewImport(text)
      if (!conflict) return store.importFromText(text, 'copy')
      setPending({ ...conflict, text })
    } catch (error) {
      store.setError('导入失败：' + (error instanceof Error ? error.message : '无法读取文件'))
    }
    return false
  }

  async function decide(mode: 'copy' | 'replace') {
    if (!pending || busy) return
    const ok = await useGameStore.getState().importFromText(pending.text, mode)
    setPending(null)
    if (ok) navigate('/game')
  }

  const close = () => setPending(null)
  const dialog = pending && (
    <Modal open title="发现同一生涯的存档" onClose={close} dismissible={!busy}>
      <div className="grid gap-3">
        <SavePreview label="本地进度" save={pending.local} />
        <SavePreview label="文件进度" save={pending.incoming} />
        <p className="text-xs leading-relaxed text-muted">覆盖前会自动备份。可在标题页的本地存档中载入备份。</p>
        <button className="btn-primary min-h-11" disabled={busy} onClick={() => void decide('copy')}>另存为新生涯</button>
        <button className="btn-secondary min-h-11" disabled={busy} onClick={() => void decide('replace')}>备份并覆盖</button>
        <button className="btn-ghost min-h-11" disabled={busy} onClick={close}>取消</button>
      </div>
    </Modal>
  )
  return { importFile, dialog }
}

export function useSavePicker() {
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const { importFile, dialog } = useImportDecision()
  const picker = (
    <>
      {dialog}
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={async event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file && await importFile(file)) navigate('/game')
        }}
      />
    </>
  )
  return { picker, chooseFile: () => input.current?.click() }
}
