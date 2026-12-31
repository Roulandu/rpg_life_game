import {passBend} from './bentPass'
import { finalBall, teammateShot } from './passFinish'
import { clearanceAction } from './clearance'
import { createRng } from '../lib'
import type { KeyMoment, KeyMomentOption } from './matchTypes'

export function lanePass(m: KeyMoment, id: string) {
  if (clearanceAction(m,id) === 'short') return true
  if (!m.id.includes(':lanes:') || !id.startsWith('seq:')) return false
  if (m.kind === 'headerDuel' && id.startsWith('seq:1:')) return false
  if (id.startsWith('seq:1:') && ['save','duel','clearance'].includes(m.kind)) return false
  return /:(split|link|combine|master|square|safe|layoff|launch|reset)(@|$)/.test(id)
}

function firstMarker(m:KeyMoment,random:boolean) {
  if(m.id.includes(':screenR:'))return 1
  if(m.id.includes(':screenL:'))return -1
  return random?-1:1
}

function marked(m:KeyMoment) {
  if(m.id.includes(':markR:'))return 1
  return m.id.includes(':markL:')?-1:0
}

function runAcross(m:KeyMoment,id:string,beat:number) {
  const last=finalBall(m,id.split('@')[0]+'@')
  const crossing=last && m.id.includes(':exchange:')
  const phase=crossing?Math.max(0,Math.min(1,(beat-14)/44)):0
  const swapped=phase>=.5
  const mark=last?marked(m)*(swapped?-1:1):0
  return {mark,swapped,crossing,phase}
}

function drift(distance:number,first:number,feint:boolean){
  return Math.max(-1,Math.min(1,distance/(feint?10:14)))*first
}

export function passLane(m: KeyMoment, id: string, beat: number) {
  const rng = createRng(m.minute,m.id.replace(':cinema:',':').replace(':readback:',':'),id.split('@')[0],'screen')
  const first = firstMarker(m,rng.chance(.5))
  const switchAt = rng.int(36,62)
  const recover=switchAt+rng.int(20,32)
  const feint=m.id.includes(':readback:') && m.kind!=='save'
  const distance=feint ? Math.max(switchAt-beat,beat-recover) : switchAt-beat
  const run=runAcross(m,id,beat)
  const mark=run.mark
  const side=mark || (distance>0 ? first : -first)
  const move=mark || drift(distance,first,feint)
  const pair=!!m.pressureRead && m.id.includes(':rushline:')
  const from=pair?switchAt-15:0
  const until=pair?switchAt+19:100
  const closes=beat<from || beat>until
  return { ...run, from, until, switchAt, pair, closes, move, side, blocked: side < 0 ? '左' : '右', open: side < 0 ? '右' : '左' }
}

type Aim = { curve?:number; x:number; y:number; timing:number; power:number }

function completed(m:KeyMoment,o:KeyMomentOption,id:string,beat:number,success:boolean){
  return success && o.assistOnSuccess && finalBall(m,id) ? teammateShot(m,o,beat) : o
}

export function readPass(m: KeyMoment, o: KeyMomentOption, id: string, aim: Aim) {
  const d = passLane(m,id,aim.timing)
  if (d.closes) return {...o,id,labelZh:o.labelZh+' · 第二名后卫补位封堵',successChance:0}
  const gap = d.side < 0 ? 76 : 24
  const bend=passBend(m,aim,d.side)
  const success = (bend?.success ?? Math.abs(aim.x-gap) <= 18) && Math.abs(aim.y-42) <= 29
  const hint = success ? '传入' + d.open + '路空当' : '后卫封住' + d.blocked + '路，空当在' + d.open + '路'
  const pass=completed(m,o,id,aim.timing,success)
  return { ...pass, id, labelZh:o.labelZh + ' · ' + (bend?.hint??hint), successChance: success ? 1 : 0 }
}

export function fieldTouch(m: KeyMoment, id: string) {
  return m.id.includes(':lanes:') && (m.kind === 'clearance' || m.kind === 'headerDuel') && /^(seq|kick):1:/.test(id)
}
