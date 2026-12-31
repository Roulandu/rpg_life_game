import {useState} from 'react'
import {controlWindow,manualChoice,parseTouch,timedDefense,type KeyMoment} from '../../../domain'
import {DuelPitch} from './DuelPitch'

function eligible(m:KeyMoment){
  return m.directed && m.options.length>0 && m.id.includes(':livefoot:') && ['duel','save'].includes(m.kind)
}

function rehearsal(m:KeyMoment){
  if(!eligible(m) || !m.outcome || m.outcome.success)return
  const input=m.sequence?.[0]??m.outcome.optionId
  const action=input.split('@')[0]
  const aim=parseTouch(input)
  const key=action.startsWith('seq:')?action:'kick:1:block'
  if(!aim?.advanced || !timedDefense(m,key) || key.endsWith(':jockey'))return
  const target=controlWindow(m,key)
  const option={...m.options[0],id:key}
  const won=(id:string)=>manualChoice(m,option,key+'@'+id.split('@')[1],false)?.successChance===1
  if(won(input))return
  function read(id:string){
    if(won(id))return '守住了！'
    const p=parseTouch(id)!
    const gap=p.timing-target.timing
    if((p.x<50)!==(target.run==='左'))return '往'+target.run+'侧封堵'
    return (gap<0?'早了':'晚了')+(Math.abs(gap)-target.radius-3)+' 格'
  }
  return {read,key}
}

export function RetryDefense({moment:m}:{moment:KeyMoment}) {
  const [open,show]=useState(false)
  const [text,set]=useState('')
  const drill=rehearsal(m)
  if(!drill || !m.options.length)return null
  function play(input:string){
    const p=parseTouch(input)
    if(p && drill)set(drill.read(input))
  }
  return <section className="my-2 text-sm">
    <button className="btn-secondary min-h-11 w-full" onClick={()=>{set('');show(!open)}}>{open?'返回正式比赛':'重练这次防守 · 不改比分'}</button>
    {open && (text?<div className="flex items-center justify-between">
      <b>练习结果 · {text}</b><button className="btn-ghost min-h-11" onClick={()=>set('')}>再练一次</button></div>:
      <DuelPitch moment={{...m,sequence:[],outcome:undefined}} awake={false} submit={play} option={{...m.options[0],id:drill.key}}/>)}
  </section>
}
