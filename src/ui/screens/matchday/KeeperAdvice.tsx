import {useMemo,useState,type ComponentType} from 'react'
import type {KeyMoment} from '../../../domain'
import {shotLesson} from './ShotLesson'

type Clip={moment:KeyMoment;id:string;success:boolean}

export function KeeperAdvice({film:Film,moment,id,success}:Clip & {film:ComponentType<Clip>}){
  const [sample,show]=useState(false)
  const tip=useMemo(()=>success?undefined:shotLesson(moment,id),[moment,id,success])
  if(!tip)return <Film moment={moment} id={id} success={success}/>
  return <>
    {sample && <b className="block bg-lime-300 p-1 text-center text-xs text-slate-950">模拟 · 不计比分</b>}
    <Film key={sample?tip.id:id} moment={moment} id={sample?tip.id:id} success={sample}/>
    <section aria-label="射门改法" data-example={tip.id} className="flex items-center gap-2 border-l-4 border-lime-300 bg-slate-900 px-2 text-xs leading-5 text-white">
      <p className="flex-1 py-2">{tip.line}</p>
      <button className="min-h-11 px-1 font-bold text-lime-300" onClick={()=>show(!sample)}>{sample?'看原球':'看改法'}</button>
    </section>
  </>
}
