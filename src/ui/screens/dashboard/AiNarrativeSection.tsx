import { Sparkles } from 'lucide-react'
import type { AiNarrative } from '../../../domain'
import { SectionTitle } from '../../components/Card'
import { AiErrorCard, NarrativeCard, NarrativeSkeleton } from './NarrativeCard'

export function AiNarrativeSection({
  busy,
  error,
  narrative,
  streamText,
  onDismiss,
  onContinue,
  onCancel,
}: {
  busy: boolean
  error: string | null
  narrative: AiNarrative | null
  /** 流式叙事的实时前缀；非流式时为空。 */
  streamText: string | null
  onDismiss: () => void
  onContinue: () => void
  onCancel: () => void
}) {
  return (
    <section className="mb-3" data-dashboard-block="week">
      <SectionTitle
        right={
          <span className="flex items-center gap-1 text-[10px] text-teal">
            <Sparkles size={11} /> AI 生成
          </span>
        }
      >
        本周 GM
      </SectionTitle>
      {busy ? (
        <NarrativeSkeleton streamText={streamText} onCancel={onCancel} />
      ) : narrative ? (
        <NarrativeCard narrative={narrative} onContinue={onContinue} />
      ) : null}
      {error ? <AiErrorCard error={error} onDismiss={onDismiss} /> : null}
    </section>
  )
}
