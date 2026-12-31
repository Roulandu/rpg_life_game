import { useState } from 'react'
import { parseTouch, passLane, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { useWindup } from './KeeperRead'
import { Athlete } from './PlayerFigure'
import { PitchGrass } from './PitchGrass'
import { useFlight } from './useFlight'

type Play = {moment:KeyMoment;id:string}
function ThrowScene({moment,id,beat,t=0}:Play & {beat:number;t?:number}) {
  const kit=useKit()
  const lane=passLane(moment,id,beat)
  const x=parseTouch(id)?.x??50
  const caught=(x<50?-1:1)===lane.side
  const endX=caught?250+lane.side*79:x*5
  const endY=caught?146:109
  const release=Math.min(1,t*4)
  const flight=Math.max(0,(t-.25)/.75)
  return <svg viewBox="0 0 500 288" className="w-full rounded-xl" role="img" aria-label="手抛反击">
    <PitchGrass near/>
    <path d="M0 277H500M90 277L138 154H362L410 277M200 154Q250 113 300 154M150 288V277H350V288"
      fill="none" stroke="#fff" strokeWidth="3"/>
    {[-1,1].map(side=><Athlete key={side} pose={{x:250+side*131,y:116,stride:Math.sin(beat/5),kick:0,
      angle:side*10,shirt:side<0?kit.mate??3:2,color:kit.color,rival:false}}/>)}
    <Athlete pose={{x:250+lane.move*79,y:151,angle:lane.move*21,stride:Math.cos(beat/5),kick:0,shirt:9,color:kit.opponent,rival:true}}/>
    <Athlete pose={{x:250,y:255,angle:-21+release*43,stride:-.6,kick:0,shirt:kit.number,keeper:true,color:kit.color,rival:false}}/>
    <circle cx={(283-7*release)*(1-flight)+endX*flight}
      cy={(204-release*39)*(1-flight)+endY*flight-51*Math.sin(Math.PI*flight)} r={11-3*flight} fill="white" stroke="#0b2334" strokeWidth="3"/>
  </svg>
}

export function KeeperThrow({moment,id,awake,submit}:Play & {awake:boolean;submit:(id:string)=>void}) {
  const {phase,reduce}=useWindup(32)
  const [lock,set]=useState<number>()
  const [press,stamp]=useState<number>()
  const beat=press??lock??(reduce?20:phase)
  return <div>
    <p className="my-2 text-sm font-bold">看对方前锋压向哪边。抛给另一侧的边后卫。</p>
    <ThrowScene moment={moment} id={id} beat={beat}/>
    <button className="btn-ghost min-h-11" onClick={()=>set(lock==null?beat:undefined)}>{lock==null?'定格观察':'恢复跑动'}</button>
    <div className="grid grid-cols-2 gap-2">{[24,76].map(x=><button key={x} className="btn-secondary min-h-12"
      onPointerDown={()=>stamp(beat)} onPointerCancel={()=>stamp(undefined)} onPointerLeave={()=>stamp(undefined)}
      onClick={()=>submit(id+'@'+[x,42,48,beat,50].join(',')+(awake?'!':''))}>抛向{x===24?'左':'右'}翼</button>)}</div>
  </div>
}

export function ThrowReplay({moment,id}:Play) {
  const t=useFlight()
  const aim=parseTouch(id)!
  const d=passLane(moment,id,aim.timing)
  const side=aim.x<50?'左':'右'
  const late=aim.timing>=d.switchAt
  const hit=d.open===side
  const early=hit!==late
  const window=early?'0–'+(d.switchAt-1):d.switchAt+'–100'
  const beat=Math.round(aim.timing*Math.min(1,t*2.4))
  return <figure aria-label="手抛时机复盘" className="my-2">
    <ThrowScene moment={moment} id={id} beat={beat} t={Math.max(0,(t-.42)/.58)}/>
    <figcaption className="p-2 text-sm font-semibold">
      前锋第 {d.switchAt} 格变向。你第 {aim.timing} 格抛向{side}路，{hit?'传到':'被截'}。
      <div className="relative my-2 h-2 rounded bg-red-400/40">
        <span className="absolute h-full rounded bg-teal" style={{left:early?0:d.switchAt+'%',width:(early?d.switchAt:100-d.switchAt)+'%'}}/>
        <b className="absolute -top-1 h-4 w-1 bg-white ring-1 ring-black" style={{left:aim.timing+'%'}}/>
      </div>
      <span className="text-xs">{side}路出手窗口 {window} 格　·　当时空当在{d.open}路</span>
    </figcaption>
  </figure>
}
