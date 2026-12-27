import type { AiNarrative } from '../../../domain'
import { AiNarrativeSection } from './AiNarrativeSection'
import { PendingMomentsCard } from './PendingMomentsCard'

export function WeekStatusBanner({
  pendingCount,
  aiBusy,
  aiError,
  narrative,
  aiStreamText,
  onDismiss,
  onContinue,
  onCancelAi,
}: {
  pendingCount: number
  aiBusy: boolean
  aiError: string | null
  narrative: AiNarrative | null
  aiStreamText: string | null
  onDismiss: () => void
  onContinue: () => void
  onCancelAi: () => void
}) {
  if (pendingCount > 0) return <PendingMomentsCard pendingCount={pendingCount} />
  if (!aiBusy && !aiError && !narrative && !aiStreamText) return null
  return (
    <AiNarrativeSection
      busy={aiBusy}
      error={aiError}
      narrative={narrative}
      streamText={aiStreamText}
      onDismiss={onDismiss}
      onContinue={onContinue}
      onCancel={onCancelAi}
    />
  )
}
