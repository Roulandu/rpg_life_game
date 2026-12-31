import {blockedForCorner,defenseCredit,saveScene,sequenceView,type KeyMoment} from '../../../domain'
import {wonSecond} from './TargetShot'
import art from '../boxBattle.png'

const shots=['近射压迫','单刀逼近','传中争夺','门前反弹','门线救险','最后一人','两人合围','脚尖解围'] as const
type Frame=typeof shots[number]
type Shot={image?:Frame;caption?:string}

function defender(m:KeyMoment):Shot|undefined{
  if(m.outcome){
    if(blockedForCorner(m,m.outcome.optionId))return {image:'脚尖解围',caption:'挡出底线 · 对方角球'}
    return
  }
  if(m.sequence?.length)return
  if(m.id.startsWith('km:defense:track:line:'))return {image:'最后一人'}
  if(m.plan==='link')return {image:'两人合围'}
}

function stop(m:KeyMoment):Shot|undefined{
  if(!m.id.includes(':onframe:'))return
  const credit=defenseCredit(m)
  if(!credit)return
  if(credit.won)return {image:'门线救险'}
  const id=m.sequence?.[1]
  if(!id || !/^seq:2:(press|recover)(@|$)/.test(id))return
  if(!wonSecond(m))return {caption:'没能挡住 · 对方进球'}
  return secondStop(m)
}

function secondStop(m:KeyMoment):Shot{
  const lost=(m.sequence?.length??0)>2 && !m.outcome?.success
  return {image:'门线救险',caption:lost?'补救成功 · 出球被断':'首下失位 · 补救成功'}
}

const opening={close:'近射压迫',rush:'单刀逼近',cross:'传中争夺'} as const
export function boxBattle(m:KeyMoment):Shot|undefined {
  if(!m.id.startsWith('km:defense:'))return
  if(m.kind==='duel')return defender(m)
  if(m.kind!=='save')return
  if(m.outcome)return stop(m)
  if(!m.sequence?.length)return {image:opening[saveScene(m)]}
  if(sequenceView(m)?.stage==='press')return {image:'门前反弹',caption:'球还在门前！'}
}

export function BoxFrame({shot}:{shot:Frame}){
  const i=shots.indexOf(shot)
  const offset=shot==='传中争夺'?12:shot==='两人合围'?113:65
  const y=Math.floor(i/2)*313.5+offset
  return <svg role="img" aria-label="漫画特写" data-scene={shot} viewBox={[i%2*627+5,y,617,186].join(' ')}
    preserveAspectRatio="xMidYMid slice">
    <image href={art} width="1254" height="1254"/>
  </svg>
}
