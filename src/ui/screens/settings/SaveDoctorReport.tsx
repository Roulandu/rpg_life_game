import { Card } from '../../components/Card'
import type { SaveDiagnosis } from '../../../store'

export function SaveDoctorReport({
  report, onBackup, onRepaired, onDismiss,
}: {
  report: SaveDiagnosis
  onBackup: () => void
  onRepaired: () => void
  onDismiss: () => void
}) {
  return (
    <Card className="mt-1.5 space-y-1.5 break-words p-3">
      <p role="status" className={`text-xs font-medium ${report.ok ? 'text-teal' : 'text-danger'}`}>{report.summaryZh}</p>
      {report.repairedIssues.map((issue, index) => (
        <p key={index} className="text-[11px] leading-relaxed text-muted">{issue.messageZh}</p>
      ))}
      {report.fatalIssues.map((issue, index) => (
        <p key={index} className="text-[11px] leading-relaxed text-danger">需人工：{issue.messageZh}</p>
      ))}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <button type="button" className="btn-secondary min-h-11 flex-1 text-xs" onClick={onBackup}>下载原件备份</button>
        {report.repairedText ? (
          <button type="button" className="btn-primary min-h-11 flex-1 text-xs" onClick={onRepaired}>下载修复副本</button>
        ) : null}
        <button type="button" className="btn-ghost min-h-11 text-xs" onClick={onDismiss}>关闭</button>
      </div>
    </Card>
  )
}
