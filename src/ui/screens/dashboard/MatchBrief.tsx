import { useState } from 'react'
import { academyTrial, duelProfile, plans, positionGroup, sequenceView, STYLE_LABELS, talentChoices,
  type Club, type KeyMoment, type WorldState } from '../../../domain'
import { nextFixtureOf, opponentOfClub } from '../../gameHelpers'
import { ReactionFrame } from '../ReactionFrame'
import { DuelPitch } from '../matchday/DuelPitch'
import { DuelReplay } from '../matchday/DuelReplay'
import './brief.css'

function makeDrill(w:WorldState,opponent:Club) {
  const user=w.players[w.playerId]
  const story=w.office!.pitch!
  const defending=['GK','DEF'].includes(positionGroup(user.position))
  const gift=w.office?.gift ?? talentChoices(w.seed)[0]
  const group=opponent.squadIds.map(id=>w.players[id]).filter(p=>p && !p.injury)
  const marker=group.find(p=>positionGroup(p.position)===(defending?'FWD':'DEF'))
  const keeper=group.find(p=>p.position==='GK')
  const m=academyTrial(w.week,gift,defending)
  if(user.position==='GK') m.kind='save'
  const prefix=defending?'km:defense:close:retry:':'km:read:carry:'
  m.id=prefix+(defending?'readback:cinema:livefoot:':'')+'lanes:craft:rushline:tempo:practice:'+opponent.id+':'+w.week
  m.duel=duelProfile(user,gift,marker,keeper)
  m.plan=story.route
  m.pressureRead=story.memories.find(x=>x.minute>0 && x.club===w.clubId)?.reaction==='press'
  return m
}

function Practice({moment:base}:{moment:KeyMoment}) {
  const [pair,challenge]=useState(!!base.pressureRead)
  const moment={...base,pressureRead:pair}
  const [input,set]=useState('')
  const option=sequenceView(moment)?.options.find(o=>o.id==='seq:1:'+moment.plan)
  if(!option) return null
  const result={...moment,sequence:[input]}
  const last=input && sequenceView(result)?.last
  return <div className="brief-drill">
    <p>{option.labelZh}　·　演练不计入战绩</p>
    {moment.plan==='link' && !['GK','DEF'].includes(moment.duel!.field!.role) &&
      <button type="button" className="btn-ghost min-h-11 text-xs" aria-pressed={pair}
        onClick={()=>{challenge(!pair);set('')}}>{pair?'回到单人防守':'加练双人封锁'}</button>}
    {!last && <DuelPitch key={String(pair)} moment={moment} option={option} awake={false} submit={set}/>}
    {last && <>
      <DuelReplay moment={result}/>
      <p role="status">{last.line}</p>
      <button type="button" className="btn-secondary w-full min-h-11 mt-2" onClick={()=>set('')}>再练一次</button>
    </>}
  </div>
}

function huddle(w:WorldState) {
  const story=w.office!.pitch!
  const partner=w.players[story.partner ?? '']
  if(story.route==='link') return partner?.nameZh
  return w.clubs[w.clubId].coach.nameZh
}

function direction(m:KeyMoment) {
  const role=m.duel?.field?.role
  if(role==='GK') return {link:'我封近角，你看摆腿。',solo:'看准他趟大那一步，冲出去！',safe:'守在门线上，等他亮出支撑脚。'}
  if(role==='DEF') return {link:'我堵回传，你去夹他！',solo:'看准他变向那一下，抢先出脚。',safe:'别吃晃，站住内线。'}
  return {link:'我会跑到他身后。等中卫一动，就传。',solo:'先骗他伸脚，再往空当趟。',safe:'先稳住球，找没人盯的那一侧。'}
}

function Brief({world:w,opponent,home}:{world:WorldState;opponent:Club;home:boolean}) {
  const [open,toggle]=useState(false)
  const m=makeDrill(w,opponent)
  const route=m.plan!
  return <section className="match-brief" aria-label="下一战战术板">
    <div className="brief-fixture">
      <div><small>{home?'主场迎战':'客场挑战'}　/　{STYLE_LABELS[opponent.style]}</small>
        <h3 style={{borderColor:opponent.colors.primary}}>{opponent.nameZh}</h3>
      </div>
      <ReactionFrame pose={route==='link'?'partner':'mentor'} label="战术板人物"/>
    </div>
    <div className="brief-voice"><strong>{huddle(w)}　/　{plans[route][0]}</strong>
      <p>“{direction(m)[route]}”</p></div>
    <button type="button" aria-expanded={open} className="brief-toggle"
      onClick={()=>toggle(!open)}>{open?'收起演练 ↑':'演练约定　↗'}</button>
    {open && <Practice moment={m}/>}
  </section>
}

export function MatchBrief({world:w,reason}:{world:WorldState;reason:string}) {
  const next=nextFixtureOf(w,w.clubId)
  const opponent=next && opponentOfClub(w,next,w.clubId)
  const p=w.office?.pitch
  if(!opponent || !next || !p?.route || p.club!==w.clubId || w.players[w.playerId].injury) {
    return <p className="my-3 text-sm leading-relaxed">{reason}</p>
  }
  return <Brief world={w} opponent={opponent} home={next.homeId===w.clubId} key={next.id+p.route}/>
}
