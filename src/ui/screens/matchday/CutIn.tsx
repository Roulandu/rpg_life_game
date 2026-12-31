import { useLayoutEffect, useRef } from 'react'
import { sequenceView, type KeyMoment } from '../../../domain'
import { ReactionFrame, type Pose } from '../ReactionFrame'
import './arena.css'

function resultPanel(m: KeyMoment): Pose {
  if (m.outcome?.goal) return 'goal'
  if (m.outcome?.assist) return 'assist'
  if (m.outcome?.success && m.kind==='duel') return 'duel'
  if (!m.outcome?.success) return 'loss'
  if (m.kind === 'save') return 'save'
  return m.kind==='clearance' ? 'strike' : 'coach'
}

function stagePanel(m: KeyMoment): Pose {
  if (m.outcome) return resultPanel(m)
  if (m.sequence?.length) return followup(m)
  if (m.plan === 'link') return 'link'
  if (m.kind === 'save') return 'save'
  if (m.kind === 'duel') return 'tackle'
  return m.kind === 'freeKick' || m.kind === 'longShot' ? 'strike' : 'read'
}

function followup(m: KeyMoment):Pose {
  if (sequenceView(m)?.stage==='counter') return 'link'
  if (m.kind==='save') return 'save'
  if (m.kind==='duel') return 'tackle'
  return 'strike'
}

function headline(m: KeyMoment) {
  const o = m.outcome
  if (!o) return m.titleZh
  if (o.goal) return '球进了！'
  if (o.assist) return '助攻！传得漂亮！'
  if (!o.success) return '差了一步'
  return m.kind === 'save' ? '守住了！' : '漂亮！'
}

export function CutIn({ moment }: { moment: KeyMoment }) {
  const frame = useRef<HTMLDivElement>(null)
  const panel = stagePanel(moment)
  useLayoutEffect(() => {
    const dialog = frame.current?.closest('[role="dialog"]')
    if (dialog) dialog.scrollTop = 0
  }, [moment.id, moment.sequence?.length, moment.outcome])
  return <div className="action-strip flash-panel" ref={frame}>
    <ReactionFrame pose={panel}/>
    <strong>{headline(moment)}</strong>
  </div>
}
