import {KeeperFooting} from './KeeperFooting'
import {KeeperAdvice} from './KeeperAdvice'
import {useState,type ComponentType} from 'react'
import {parseTouch,manualChoice,liveShot,type KeyMoment} from '../../../domain'

type Point={x:number;y:number}
export function ShotTrigger({point,focus,shoot}:{point?:Point;focus:(on:boolean)=>void;shoot:(p:Point)=>void}){
  if(!point)return null
  return <button type="button" aria-label="球门前出脚" className="absolute bottom-1 right-1 touch-none select-none rounded-xl bg-accent px-3 text-xs font-bold text-slate-950 min-h-11 active:scale-95"
    onPointerDown={()=>focus(true)} onPointerUp={()=>focus(false)} onPointerLeave={()=>focus(false)}
    onPointerCancel={()=>focus(false)} onClick={()=>shoot(point)}>按住慢放<br/>松手出脚</button>
}

type Clip={moment:KeyMoment;id:string;success:boolean}
type Attempt={moment:KeyMoment;id:string;awake:boolean;submit:(id:string)=>void}
type Props=Clip & {play:ComponentType<Attempt>;film:ComponentType<Clip>}

export function Practice({moment,id,success,film:Film,play:Play}:Props){
  const [shot,set]=useState<string>()
  const key=id.split('@')[0]
  const awake=id.endsWith('!')
  if(shot==='timing')return <KeeperFooting moment={moment} id={id} film={Film} back={()=>set(undefined)}/>
  if(shot===undefined)return <>
    <KeeperAdvice film={Film} moment={moment} id={id} success={success}/>
    {!success && moment.duel?.field && liveShot(moment,key) &&
      <div className="mt-1 flex gap-1">
        {parseTouch(id)?.advanced && <button className="btn-ghost min-h-11 flex-1 text-sm" onClick={()=>set('timing')}>只改出脚时机</button>}
        <button className="btn-secondary min-h-11 flex-1" onClick={()=>set('')}>重练这一脚</button>
      </div>}
  </>
  const result=manualChoice(moment,{...moment.options[0],id:key,labelZh:'练习'},shot,awake)
  return <div className="rounded-xl border border-teal/40 p-1">
    <div className="flex items-center justify-between text-xs"><p>练习不改比分和评分</p>
      <button className="btn-ghost min-h-11" onClick={()=>set(undefined)}>回到原球</button></div>
    {result?<section aria-label="重练结果">
      <p className="text-accent">{result.labelZh}</p>
      <Film moment={moment} id={shot} success={result.successChance===1}/>
      <button className="btn-secondary w-full min-h-11" onClick={()=>set('')}>再练一次</button>
    </section>:<Play moment={moment} id={key} awake={awake} submit={set}/>}
  </div>
}
