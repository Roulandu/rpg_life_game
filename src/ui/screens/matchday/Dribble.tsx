import {CutTrace,PushBall,TrackRun} from './DribbleDrive'
import { useState, type PointerEvent } from 'react'
import { markerAt, parseTouch, sequenceView, type KeyMoment } from '../../../domain'
import { useWindup } from './KeeperRead'
import { useFlight } from './useFlight'
import { useKit } from './ReadPlay'
import { Athlete } from './PlayerFigure'
import { PitchGrass } from './PitchGrass'

type Move={beat:number; feint:number}
type Scene = Move & {preview?:number;moment:KeyMoment; cut?:number; travel?:number; won?:boolean}
function Standoff({moment,beat,feint,preview,cut=50,travel=0,won}:Scene) {
  const kit=useKit()
  const mark=markerAt(moment,beat,feint)
  const shift=feint===50?0:Math.sign(feint-50)
  const stride=Math.sin(beat*.2+travel*18)
  const t=travel
  const side=mark.side
  const drive=(cut-50)*3.8
  const x=250+shift*18*(1-t)+drive*t
  const y=274-(won?168:82)*t
  const front=250+side*(feint===50?27:66)
  const shake=t*(1-t)*4
  const marker=front+(won?side*34:x-front)*t
  const ball=x+17-30*shake+shift*9*(1-t)
  return <TrackRun x={x} y={y} won={won} t={t}>
    <PitchGrass/>
    <g stroke="#caffe8" strokeWidth="3" fill="none">
      <path d="M0 57H500M123 57L51 147H449L377 57M167 147Q250 192 333 147M187 57V23H313V57"/>
      <path strokeDasharray="6 7" d={'M'+front+' 160L'+marker+' 211'}/>
    </g>
    <Athlete pose={{x:250,y:72,shirt:1,rival:true,keeper:true,angle:0,stride:.4,kick:0,color:'#ff7126'}}/>
    {mark.press && <Athlete pose={{x:250-side*(72+24*t),y:169+22*t,shirt:4,rival:true,color:kit.opponent,angle:-side*22,stride:-stride,kick:shake}}/>}
    <Athlete pose={{x:marker,y:167+35*t,shirt:5,rival:true,angle:side*(feint===50?9:28),stride,kick:shake,color:kit.opponent}}/>
    {shift!==0 && <path d={'M250 269Q'+(250+shift*88)+' 212 '+(250+shift*59)+' 209'} fill="none" stroke="#9cfbff" strokeWidth="4" strokeDasharray="7 6"/>}
    {preview && <CutTrace side={shift} lane={preview}/>}
    <Athlete pose={{x,y,shirt:kit.number,color:kit.color,rival:false,angle:(1-t)*shift*23+drive*.28*shake,stride:-stride,kick:shake}}/>
    <PushBall x={x} y={y} ball={ball} t={t} won={won} marker={marker}/>
  </TrackRun>
}

type Props={moment:KeyMoment;id:string;awake:boolean;submit:(id:string)=>void}
export function Dribble({moment,id,awake,submit}:Props) {
  const {phase,reduce}=useWindup(32)
  const [preview,trace]=useState<number>()
  const [step,feint]=useState<Move>()
  const beat=step?.beat ?? (reduce?50:phase)
  function take(x:number) {
    trace(undefined)
    if (!step) return feint({beat,feint:x<50?20:80})
    submit(id+'@'+[x,31,65,beat,step.feint].join(',')+(awake?'!':''))
  }
  function release(e:PointerEvent<SVGSVGElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const rect=e.currentTarget.getBoundingClientRect()
    const x=(e.clientX-rect.x)/rect.width
    take(step && x>.39 && x<.61 ? 50 : x<.5?22:78)
  }
  return <section className="my-2" aria-label="带球过人">
    <p className="mb-2 text-sm font-bold">{step?'看防守人的重心，选一条路切入。':'先向一边虚晃，再从空隙趟过。可以在球场上划两次。'}</p>
    <svg viewBox="0 0 500 310" className="w-full touch-none rounded-xl" role="img" aria-label="虚晃与防守补位"
      onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerUp={release}>
      <Standoff preview={preview} moment={moment} beat={beat} feint={step?.feint??50}/>
    </svg>
    <div className="mt-2 flex gap-1">
      {(step?[22,50,78]:[20,80]).map(x=><button className="btn-secondary min-h-12 flex-1 px-1 text-sm"
        key={x} onPointerDown={()=>{if(step)trace(x)}} onPointerCancel={()=>trace(undefined)}
        onPointerLeave={()=>trace(undefined)} onClick={()=>take(x)}>{buttonLabel(x)}</button>)}
    </div>
    {step && <button className="btn-ghost min-h-11 w-full" onClick={()=>feint(undefined)}>收脚重来</button>}
  </section>
}

function buttonLabel(x:number) {
  if (x===50) return '穿过中路'
  const side=x<50?'左':'右'
  return '向'+side+(x===20 || x===80?'虚晃':'切入')
}

export function DribbleReplay({moment,id}:{moment:KeyMoment;id:string}) {
  const t=useFlight()
  const {timing,curve,x}=parseTouch(id)!
  const won=sequenceView(moment)?.last?.success
  const cut=x===50?'直穿中路':x<50?'左切':'右切'
  return <figure className="my-2" aria-label="变向回放">
    <svg viewBox="0 0 500 310" className="w-full rounded-xl">
      <Standoff moment={moment} beat={timing} feint={curve} cut={x} won={won} travel={t}/>
    </svg>
    <figcaption className="my-1 text-sm font-bold">{curve<50?'左晃':'右晃'} · {cut} · {won?'过掉防守':'被截下'}</figcaption>
  </figure>
}
