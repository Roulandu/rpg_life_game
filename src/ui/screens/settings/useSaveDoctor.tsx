import { useRef, useState } from 'react'
import { useGameStore } from '../../../store'
import type { SaveDiagnosis } from '../../../store'
import { exportTextFile } from '../../../platform'

interface DoctorState {
  report: SaveDiagnosis
  text: string
  filename: string
}

/** 旧存档体检：只读诊断，报告问题；可验证项生成修复副本供下载，原文与库一律不动。 */
export function useSaveDoctor() {
  const diagnoseSave = useGameStore((state) => state.diagnoseSave)
  const setNotice = useGameStore((state) => state.setNotice)
  const setError = useGameStore((state) => state.setError)
  const fileRef = useRef<HTMLInputElement>(null)
  const [doctor, setDoctor] = useState<DoctorState | null>(null)
  const selection = useRef(0)

  async function diagnoseFile(file: File) {
    const current = ++selection.current
    setDoctor(null)
    try {
      // 备份要保留 UTF-8 文件头与换行。遇到非法字节时拒绝有损解码。
      const bytes = await file.arrayBuffer()
      if (current !== selection.current) return
      const text = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true }).decode(bytes)
      setDoctor({ report: diagnoseSave(text), filename: file.name, text })
    } catch (error) {
      if (current !== selection.current) return
      if (error instanceof TypeError) {
        setError('无法无损读取 UTF-8 存档，请保留原件并检查编码。')
        return
      }
      setError(`体检失败：${error instanceof Error ? error.message : '无法读取文件'}`)
    }
  }

  async function download(repaired: boolean) {
    if (!doctor) return
    const text = repaired ? doctor.report.repairedText : doctor.text
    if (text === null) return
    const base = doctor.filename.replace(/\.json$/i, '').replace(/[^\p{L}\p{N}_-]/gu, '_').slice(0, 72) || 'save'
    const result = await exportTextFile(text, base + (repaired ? '-repaired.json' : '-backup.json'))
    if (result.ok) setNotice(result.locationZh)
    else setError(result.messageZh)
  }

  const picker = (
    <input
      ref={fileRef}
      type="file"
      accept=".json,application/json"
      className="hidden"
      onChange={async (event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) await diagnoseFile(file)
      }}
    />
  )

  return {
    picker,
    doctor,
    run: () => fileRef.current?.click(),
    downloadBackup: () => download(false),
    downloadRepaired: () => download(true),
    dismiss: () => setDoctor(null),
  }
}
