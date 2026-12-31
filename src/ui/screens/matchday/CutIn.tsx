import { useLayoutEffect, useRef } from 'react'
import { sequenceView, type KeyMoment } from '../../../domain'
import artwork from '../closeups.png'
import './arena.css'

const poses = { read: 0, link: 1, save: 2, tackle: 3, strike: 4, goal: 5, loss: 6, coach: 7 }

function resultPanel(m: KeyMoment): keyof typeof poses {
  if (m.outcome?.goal || m.outcome?.assist) return 'goal'
  if (!m.outcome?.success) return 'loss'
  if (m.kind === 'save') return 'save'
  return 'coach'
}

function stagePanel(m: KeyMoment): keyof typeof poses {
  if (m.outcome) return resultPanel(m)
  if (m.sequence?.length) return sequenceView(m)?.stage === 'counter' ? 'link' : 'strike'
  if (m.plan === 'link') return 'link'
  if (m.kind === 'save') return 'save'
  if (m.kind === 'duel') return 'tackle'
  return m.kind === 'freeKick' || m.kind === 'longShot' ? 'strike' : 'read'
}

function headline(m: KeyMoment) {
  const o = m.outcome
  if (!o) return m.titleZh
  if (o.goal) return '球进了！'
  if (o.assist) return '这一球，你来喂！'
  if (!o.success) return '差了一步'
  return m.kind === 'save' ? '守住了！' : '漂亮！'
}

export function CutIn({ moment }: { moment: KeyMoment }) {
  const frame = useRef<HTMLDivElement>(null)
  const panel = stagePanel(moment)
  const index = poses[panel]
  const view = [index % 2 * 627 + 3, Math.floor(index/2) * 313.5 + 4, 621, 305]
  useLayoutEffect(() => {
    const dialog = frame.current?.closest('[role="dialog"]')
    if (dialog) dialog.scrollTop = 0
  }, [moment.id, moment.sequence?.length, moment.outcome])
  return <div className="action-strip flash-panel" ref={frame}>
    <svg viewBox={view.join(' ')} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <image href={artwork} width="1254" height="1254"/>
    </svg>
    <strong>{headline(moment)}</strong>
  </div>
}
