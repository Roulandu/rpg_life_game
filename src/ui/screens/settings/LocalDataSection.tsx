import type { ReactNode, RefObject } from 'react'
import { Download, Save, Stethoscope, Upload } from 'lucide-react'
import { formatSeasonLabel } from '../../../lib'
import { Card, SectionTitle } from '../../components/Card'
import { SaveDoctorReport } from './SaveDoctorReport'
import type { SaveDiagnosis } from '../../../store'

export interface DoctorPanel {
  diagnosis: SaveDiagnosis | null
  onPick: () => void
  onBackup: () => void
  onRepaired: () => void
  onDismiss: () => void
}

interface Props {
  season: number
  week: number
  fileRef: RefObject<HTMLInputElement | null>
  onSave: () => void
  onExport: () => void
  onImportFile: (file: File) => Promise<boolean>
  onImported: () => void
  doctor: DoctorPanel
}

function DataAction({ icon, label, hint, bordered, onClick }: {
  icon: ReactNode
  label: string
  hint: string
  bordered?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`flex min-h-[44px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-card-2/60 ${
        bordered ? 'border-t border-line-soft' : ''
      }`}
      onClick={onClick}
    >
      <span className="text-muted">{icon}</span>
      <span className="flex-1 text-xs text-text">{label}</span>
      <span className="text-[10px] text-dim">{hint}</span>
    </button>
  )
}

export function LocalDataSection({
  season, week, fileRef, onSave, onExport, onImportFile, onImported, doctor,
}: Props) {
  return (
    <section className="mb-3">
      <SectionTitle>本地数据</SectionTitle>
      <Card className="p-0">
        <DataAction icon={<Save size={15} />} label="立即保存"
          hint={`${formatSeasonLabel(season)} 第 ${week} 周`} onClick={onSave} />
        <DataAction icon={<Download size={15} />} label="导出当前存档" hint="JSON" bordered onClick={onExport} />
        <DataAction icon={<Upload size={15} />} label="导入存档" hint="同一生涯可另存或覆盖" bordered
          onClick={() => fileRef.current?.click()} />
        <DataAction icon={<Stethoscope size={15} />} label="体检旧存档" hint="仅诊断 · 不改原件" bordered
          onClick={doctor.onPick} />
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (!file) return
            const ok = await onImportFile(file)
            if (ok) onImported()
          }}
        />
      </Card>
      {doctor.diagnosis ? (
        <SaveDoctorReport report={doctor.diagnosis}
          onBackup={doctor.onBackup}
          onRepaired={doctor.onRepaired}
          onDismiss={doctor.onDismiss} />
      ) : null}
    </section>
  )
}
