import {WingHint} from './PassWindow'
import {useReceiver} from './ShotFinish'
import {ReceiverLabel} from './CurvePass'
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
  const left=useReceiver()
  const right=useReceiver(true)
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
      angle:side*10,shirt:side<0?left?.number??kit.mate??3:right?.number??2,color:kit.color,rival:false}}/>)}
    <Athlete pose={{x:250+lane.move*79,y:151,angle:lane.move*21,stride:Math.cos(beat/5),kick:0,shirt:9,color:kit.opponent,rival:true}}/>
    <Athlete pose={{x:250,y:255,angle:-21+release*43,stride:-.6,kick:0,shirt:kit.number,keeper:true,color:kit.color,rival:false}}/>
    <circle cx={(283-7*release)*(1-flight)+endX*flight}
      cy={(204-release*39)*(1-flight)+endY*flight-51*Math.sin(Math.PI*flight)} r={11-3*flight} fill="white" stroke="#0b2334" strokeWidth="3"/>
  </svg>
}

function WingSignal({beat,loop}:{beat:number;loop:boolean}){
  return <span role="status" className="text-xs font-bold">{loop && beat<=26?'新一轮 · 重新判断接应侧':''}</span>
}

export function KeeperThrow({moment,id,awake,submit}:Play & {awake:boolean;submit:(id:string)=>void}) {
  const [lock,set]=useState<number>()
  const [wing,pick]=useState<number>()
  const [press,stamp]=useState<number>()
  const {phase,reduce,loop}=useWindup(32,lock!=null || press!=null)
  const beat=press??lock??(reduce?20:phase)
  const lane=passLane(moment,id,beat)
  function send(x:number) {
    if(lock!=null){stamp(undefined);pick(x);return}
    submit(id+'@'+[x,42,48,beat,50].join(',')+(awake?'!':''))
  }
  return <div>
    <p className="my-2 text-sm font-bold">等前锋压上，轻点另一侧的接应人快发。</p>
    <div className="relative">
    <ThrowScene moment={moment} id={id} beat={beat}/>
    {[24,76].map(x=><button aria-label={'点选'+(x<50?'左':'右')+'翼接应'} key={x} className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/55"
      style={{left:x+'%',top:'30%'}} onPointerDown={()=>stamp(beat)} onPointerCancel={()=>stamp(undefined)}
      onPointerLeave={()=>stamp(undefined)} onClick={()=>send(x)}/>)}
    </div>
    <div aria-label="手抛出手窗口" className="mt-2 text-xs font-bold">
      <div className="flex justify-between"><span>第 {lane.switchAt} 格变向</span>
        <span className="text-accent">当前 {beat}　{lane.open}翼可接</span></div>
      <div className="relative my-2 h-2 rounded bg-teal">
        <span className="absolute right-0 h-full bg-amber-400" style={{left:lane.switchAt+'%'}}/>
        <b className="absolute -top-1 h-4 w-1 bg-white ring-1 ring-black" style={{left:beat+'%'}}/>
      </div>
    </div>
    <button className="btn-ghost min-h-11" onClick={()=>set(lock==null?beat:undefined)}>{lock==null?'定格读球':'恢复实时 · 看准再出手'}</button>
    <WingSignal beat={beat} loop={loop}/>
    <ThrowButtons beat={beat} wing={wing} fixed={lock!=null} lane={lane} pick={pick} stamp={stamp} send={send}/>
  </div>
}

type ThrowKeys={
  beat:number;wing?:number;fixed:boolean;lane:ReturnType<typeof passLane>
  pick:(n?:number)=>void;stamp:(n?:number)=>void;send:(n:number)=>void
}

function ThrowButtons({beat,wing,fixed,lane,pick,stamp,send}:ThrowKeys){
  return <div className="grid grid-cols-2 gap-2" aria-label="手抛固定出手区">{[24,76].map(x=>{
    const side=x===24?'左翼':'右翼'
    const selected=x===wing
    const back=!!wing && !selected && !fixed
    return <button key={x} className={(selected?'btn-primary':'btn-secondary')+' min-h-16 flex-col px-1 text-sm'}
      aria-pressed={selected} aria-label={wing||fixed?undefined:'抛向'+side}
      onPointerDown={()=>{if(!back && !fixed)stamp(beat)}} onPointerCancel={()=>stamp(undefined)}
      onPointerLeave={()=>stamp(undefined)} onClick={()=>back?pick(undefined):send(x)}>
      {fixed?'预选'+side:back?'换边':<><span>{selected?'现在抛向'+side:'抛向'+side}</span>
        {!selected && <ReceiverLabel right={x>50}/>}<WingHint x={x} lane={lane}/></>}
    </button>
  })}</div>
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
