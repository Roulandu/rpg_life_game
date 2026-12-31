import { parseTouch, sidelinePress, type KeyMoment } from '../../../domain'
import { useWindup } from './KeeperRead'
import { useFlight } from './useFlight'
import { useKit } from './ReadPlay'
import { PitchGrass } from './PitchGrass'
import { PitchGesture } from './PitchGesture'
import { Athlete } from './PlayerFigure'
import { useState } from 'react'

type Play={moment:KeyMoment;id:string}
function Scene({moment,beat,x=50,t=0,success=false}:{moment:KeyMoment;beat:number;x?:number;t?:number;success?:boolean}) {
  const kit=useKit()
  const {offset,blocked}=sidelinePress(moment,beat)
  const side=Math.sign(x-50)
  const travel=success?t:Math.min(.42,t)-Math.max(0,t-.42)*.34
  return <svg role="img" aria-label="边线两侧的逼抢" viewBox="0 0 500 310" className="rounded-xl w-full">
    <PitchGrass near/>
    <path d="M105 43L25 310M395 43L475 310M0 265H500" stroke="white" strokeWidth="3"/>
    <path d="M250 245L32 95M250 245L468 95" stroke="#fff9" strokeWidth="4" strokeDasharray="7 7"/>
    <Athlete pose={{x:250+96*offset,y:179,angle:blocked*18,kick:t,stride:Math.sin(beat*.14),shirt:9,color:kit.opponent,rival:true}}/>
    <Athlete pose={{x:250,y:264,angle:side*8,kick:Math.sin(t*Math.PI),stride:.8,shirt:kit.number,color:kit.color,rival:false}}/>
    <circle cx={250+side*222*travel} cy={245-150*travel} r="11" fill="#fff" stroke="#051726" strokeWidth="3"/>
  </svg>
}

export function Touchline({moment,id,awake,submit}:Play & {awake:boolean;submit:(id:string)=>void}) {
  const {phase,reduce}=useWindup(33)
  const [frozen,set]=useState<number>()
  const beat=frozen ?? (reduce?35:phase)
  function kick(right:boolean) {submit(id+'@'+[right?94:6,36,62,beat,50].join(',')+(awake?'!':''))}
  return <section className="my-2 text-sm">
    <p className="font-bold mb-2">避开扑上来的前锋，朝另一侧横划，把球踢出边线。</p>
    <PitchGesture commit={kick}><Scene moment={moment} beat={beat}/></PitchGesture>
    <button type="button" className="btn-ghost min-h-11" onClick={()=>set(frozen==null?beat:undefined)}>
      {frozen==null?'定格观察':'恢复跑动'}</button>
    <div className="grid grid-cols-2 gap-2">
      <button className="btn-secondary min-h-12" onClick={()=>kick(false)}>踢向左边线</button>
      <button className="btn-secondary min-h-12" onClick={()=>kick(true)}>踢向右边线</button>
    </div>
  </section>
}

export function SidelineReplay({moment,id}:Play) {
  const t=useFlight()
  const a=parseTouch(id)!
  const success=!!moment.outcome?.success
  return <figure aria-label="边线解围回放">
    <Scene moment={moment} beat={a.timing} x={a.x} t={t} success={success}/>
    <figcaption>{a.x<50?'左侧':'右侧'} · {success?'踢出边线，赢得回防时间':'打在前锋腿上，弹回禁区'}</figcaption>
  </figure>
}
