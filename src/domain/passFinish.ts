import type { KeyMoment, KeyMomentOption, MatchReport, MatchSide } from './matchTypes'
import { positionGroup } from './attributes'

export function finalBall(m:KeyMoment,id:string) {
  return m.id.includes(':finish:') && /^seq:\d+:(split|launch|square|master|layoff)@/.test(id)
}

export function teammateShot(m:KeyMoment,o:KeyMomentOption,beat:number) {
  const keeper=m.duel?.field?.keeper ?? 60
  const skill=m.duel?.vision ?? 60
  const space=Math.max(0,1-Math.abs(beat-58)/35)
  const goal=m.roll<.46+(skill-keeper)/260+space*.19
  return {...o,assistOnSuccess:goal,ratingOnSuccess:goal?o.ratingOnSuccess:.3,
    moraleOnSuccess:goal?o.moraleOnSuccess:1}
}

export function passReceiver(report:MatchReport,side:MatchSide,partner?:string) {
  const candidates=report.lineups?.[side].filter(p=>!p.isUser && p.position!=='GK') ?? []
  return candidates.find(p=>p.id===partner) ?? candidates.find(p=>positionGroup(p.position)==='FWD') ??
    candidates.find(p=>positionGroup(p.position)==='MID') ?? candidates[0]
}