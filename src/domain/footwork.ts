import {createRng} from '../lib'
import type {KeyMoment, KeyMomentOption} from './matchTypes'

export function carriesBall(m:KeyMoment,id:string) {
  if (!m.id.startsWith('km:read:carry:') || !m.duel?.field) return false
  return /^seq:1:(dribble|solo|masterRun)(@|$)/.test(id)
}

export function markerAt(m:KeyMoment,beat:number,feint:number) {
  const rng=createRng(m.minute,m.id,'footwork')
  const lane=rng.chance(.5)?-1:1
  const initial=beat<rng.int(41,63)?lane:-lane
  const wrongFoot=(m.duel?.burst??50)-(m.duel?.field?.pressure??50)
  const fooled=feint!==50 && Math.abs(beat-50)<=Math.max(13,30+wrongFoot*.25)
  const side=fooled ? Math.sign(feint-50) : initial
  return {side,initial,fooled,press:!!m.pressureRead && fooled}
}

type Input={x:number;timing:number;curve:number}
export function dribbleResult(m:KeyMoment,o:KeyMomentOption,id:string,a:Input) {
  const mark=markerAt(m,a.timing,a.curve)
  const lane=Math.abs(a.x-50)<12?0:Math.sign(a.x-50)
  const hit=mark.press ? lane===0 : lane===-mark.side
  const line=hit ? gained(mark.press,mark.fooled) : checked(mark.press,lane)
  return {...o,id,labelZh:(hit && mark.fooled?'精准变向 · ':'')+o.labelZh+' · '+line,successChance:Number(hit)}
}

function gained(press:boolean,fooled:boolean) {
  if (press) return '从两人之间穿过'
  return fooled ? '骗过重心，反向趟开' : '抢到外侧身位'
}

function checked(press:boolean,lane:number) {
  if (press) return '第二个人补到边路'
  return lane ? '撞上防守人伸出的脚' : '中路没有缝隙'
}
