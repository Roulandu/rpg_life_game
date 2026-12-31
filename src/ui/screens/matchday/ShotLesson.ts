import {keeperPose,manualChoice,parseTouch,studied,strikeStyle,type KeyMoment} from '../../../domain'

type Aim=NonNullable<ReturnType<typeof parseTouch>>
type Change={timing?:number;x?:number;curve?:number}
type Check=(change:Change,line:string)=>Suggestion|undefined
type Suggestion={id:string;line:string}

function demonstration(m:KeyMoment,key:string,a:Aim):Check{
  const base={...m.options[0],id:key}
  return (change,line)=>{
    const {x,y,power,timing,curve}= {...a,...change}
    const id=key+'@'+[x,y,power,timing,curve??50].join(',')+(a.awake?'!':'')
    if(manualChoice(m,base,id,a.awake)?.successChance===1)return {id,line}
  }
}

function delay(a:Aim,end:number,check:Check){
  for(let timing=a.timing+4;timing<=end;timing+=2){
    const shot=check({timing},'等门将先动，晚 '+(timing-a.timing)+' 格再踢，力度和落点不变。')
    if(shot)return shot
  }
}

function turn(a:Aim,check:Check){
  const x=a.x>50?39:61
  const side=x===39?'左':'右'
  return check({x},'门将够得着原来的落点。时机不变，改打'+side+'角。')
}

export function shotLesson(m:KeyMoment,id:string){
  const a=parseTouch(id)
  if(!a?.advanced || !m.duel?.field)return
  const key=id.split('@')[0]
  const check=demonstration(m,key,a)
  if(/:(lob|panenka)$/.test(key))return chipTiming(a,check)
  const style=strikeStyle(m,key)
  if(style && (a.timing<style.start || a.timing>style.end))return
  return counter(m,a,style?.end??95,check)
}

function chipTiming(a:Aim,check:Check){
  for(let delta=1;delta<=100;delta++){
    for(const timing of [a.timing+delta,a.timing-delta]){
      if(timing<0 || timing>100)continue
      const line='保持落点和力度，'+(timing>a.timing?'晚':'早')+delta+' 格挑射，越过门将。'
      const shot=check({timing},line)
      if(shot)return shot
    }
  }
}

function counter(m:KeyMoment,a:Aim,end:number,check:Check){
  const pose=keeperPose(m,a.timing,a.curve)
  if(pose.t===0)return delay(a,end,check)
  if(studied(m) && a.curve===50){
    const side=a.x>50?'左':'右'
    const fake=check({curve:a.x>50?20:80},'先向'+side+'假射骗开门将，再打原来的位置。')
    if(fake)return fake
  }
  return turn(a,check)
}
