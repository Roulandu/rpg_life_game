import {boxBattle,BoxFrame} from './BoxBattle'
import {matchFrame,MatchFrame} from './MatchFrames'
import {StandReaction} from './StandReaction'
import type {MatchReport} from '../../../domain'
import {twoSteps} from './ReadWindow'
import { useLayoutEffect, useRef } from 'react'
import { sequenceView, type KeyMoment } from '../../../domain'
import { ReactionFrame, type Pose } from '../ReactionFrame'
import './arena.css'

function setback(m: KeyMoment):Pose {
  if (m.kind==='save' && m.id.startsWith('km:defense:close:line:')) return 'conceded'
  if (m.kind==='duel') return 'beaten'
  if (m.kind==='penalty' || m.kind==='longShot' || m.kind==='oneOnOne') return 'miss'
  return 'loss'
}

function resultPanel(m: KeyMoment): Pose {
  if(twoSteps(m))return successPanel(m)
  if (m.outcome?.goal) return 'goal'
  if (m.outcome?.assist) return 'assist'
  return m.outcome?.success ? successPanel(m) : setback(m)
}

function successPanel(m: KeyMoment): Pose {
  if (m.kind==='duel') return 'duel'
  if (m.kind === 'save') return m.sequence?.length ? 'gloves' : 'save'
  return m.kind==='clearance' ? 'strike' : 'coach'
}

function stagePanel(m: KeyMoment): Pose {
  if (m.outcome) return resultPanel(m)
  if (m.sequence?.length) return followup(m)
  if (m.plan === 'link') return 'link'
  if (m.kind === 'save') return 'gloves'
  if (m.kind === 'duel') return 'tackle'
  return m.kind === 'freeKick' || m.kind === 'longShot' ? 'strike' : 'read'
}

function followup(m: KeyMoment):Pose {
  if (sequenceView(m)?.stage==='counter') return m.kind==='save' ? 'save' : 'link'
  if (m.kind==='save') return 'save'
  if (m.kind==='duel') return 'tackle'
  return 'strike'
}

function inPlay(m:KeyMoment) {
  if(m.sequence?.length)return matchFrame(m) ?? m.titleZh
  if(m.kind==='save'||m.kind==='duel')return m.titleZh
  if(m.plan==='link')return '斜线接应'
  if(m.plan==='solo')return '虚晃变向'
  return m.plan==='safe'?'稳住节奏':m.titleZh
}

function headline(m: KeyMoment) {
  const o = m.outcome
  if (!o) return inPlay(m)
  if (o.goal) return '球进了！'
  if (o.assist) return '助攻！传得漂亮！'
  if (!o.success && setback(m)==='conceded') return '球进了本方球门'
  if (!o.success) return '差了一步'
  return m.kind === 'save' ? '守住了！' : '漂亮！'
}

export function CutIn({ moment,match }: { moment: KeyMoment;match?:MatchReport }) {
  const frame = useRef<HTMLDivElement>(null)
  const panel = stagePanel(moment)
  const box=boxBattle(moment)
  const scene=matchFrame(moment)
  useLayoutEffect(() => {
    const dialog = frame.current?.closest('[role="dialog"]')
    if (dialog) dialog.scrollTop = 0
  }, [moment.id, moment.sequence?.length, moment.outcome])
  return <div className="action-strip flash-panel" ref={frame}>
    {box?.image?<BoxFrame shot={box.image}/>:scene?<MatchFrame scene={scene}/>:<ReactionFrame pose={panel}/>}
    {match && <StandReaction match={match} moment={moment}/>}
    <strong>{box?.caption??twoSteps(moment)??headline(moment)}</strong>
  </div>
}
