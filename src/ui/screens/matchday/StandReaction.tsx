import {baitSide,type KeyMoment,type MatchReport} from '../../../domain'
import scenes from '../standScenes.png'
import {crowdReaction} from './ReactionStory'
import './standReaction.css'

export function StandReaction({match,moment}:{match:MatchReport;moment:KeyMoment}) {
  const reaction=crowdReaction(match,moment)
  if(!reaction)return null
  const {frame,call}=reaction
  const box=[frame%2*627+5,Math.floor(frame/2)*313.5+4,617,305]
  return <div className="stand-panel" aria-label="场边回应">
    <svg viewBox={box.join(' ')} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href={scenes} width="1254" height="1254"/>
    </svg>
    {call && <span>{call}</span>}
  </div>
}

export function FilmCue({m,turn}:{m:KeyMoment;turn:number}) {
  if(m.id.includes(':disguise:') && !m.sequence?.length)return <p className="mb-1 text-xs font-bold text-accent">
    延迟变向 · {turn<.8?'先沉肩，别扑！':'看第二步！'}
  </p>
  const side=baitSide(m)
  if(!side || m.sequence?.length)return null
  const direction=side===1?'右':'左'
  return <div aria-label="录像里的假动作" className="mb-1 flex items-center justify-between gap-2 bg-slate-900 px-2 py-1 text-xs font-bold text-lime-200">
    <span>录像预警 · 佯攻{direction}侧</span>
    <span>{turn<.54?'第一步 · 沉肩':'第二步 · 变向！'}</span>
  </div>
}
