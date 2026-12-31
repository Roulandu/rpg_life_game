import {useState,type PointerEvent} from 'react'
import {switchLane,type KeyMoment} from '../../../domain'
import {useKit} from './ReadPlay'
import {useWindup} from './KeeperRead'
import {PitchGrass} from './PitchGrass'
import {Athlete} from './PlayerFigure'

type Props={moment:KeyMoment;id:string;awake:boolean;submit:(s:string)=>void}
type Path=NonNullable<ReturnType<typeof switchLane>>

function laneName(x:number){return x<37?'封左路':x>63?'封右路':'封中路'}

function Run({lane,phase,x}:{lane:Path;phase:number;x:number}) {
  const kit=useKit()
  const start=250+lane.side*(lane.cut?175:42)
  const end=lane.x*5
  const t=Math.min(1,phase*1.65)
  const s=Math.max(0,phase*2-1)
  const runX=250-lane.side*61+(end-250+lane.side*61)*t
  const block=!!x && Math.abs(x-lane.x)<=10
  const passX=start+(end-start)*s
  const passY=163+35*s
  return <>
    <PitchGrass near/>
    <path d="M0 297L80 129H420L500 297M143 310V282H357V310" fill="none" stroke="white" strokeWidth="3"/>
    <path d={'M'+(250-lane.side*61)+' 93L'+runX+' '+(100+t*94)}
      fill="none" stroke="#edff8d" strokeWidth="6" strokeDasharray="5 9"/>
    <Athlete pose={{x:start,y:154,shirt:9,rival:true,color:kit.opponent,angle:-lane.side*12,stride:.4,kick:s}}/>
    <Athlete pose={{x:runX,y:100+94*t,shirt:7,rival:true,color:kit.opponent,angle:lane.side*11,stride:Math.sin(14*t),kick:0}}/>
    <Athlete pose={{x:250+(x*5-250)*s,y:267-49*s,shirt:kit.number,rival:false,color:kit.color,angle:lane.side*s*18,stride:-.6,kick:s}}/>
    <circle cx={passX} cy={passY} r="10" fill="white" stroke="#081c32" strokeWidth="3"/>
    {phase>=.96&&block&&<circle cx={passX} cy={passY} r="22" fill="none" stroke="#e8ff4e" strokeWidth="5"/>}
  </>
}

export function SwitchIntercept({moment,id,awake,submit}:Props){
  const lane=switchLane(moment)!
  const {phase,reduce}=useWindup(24)
  const [x,set]=useState(50)
  function steer(e:PointerEvent<SVGSVGElement>) {
    const box=e.currentTarget.getBoundingClientRect()
    return Math.max(5,Math.min(95,Math.round(100*(e.clientX-box.left)/box.width)))
  }
  function block(n:number){submit(id+'@'+[n,66,65,50,50].join(',')+(awake?'!':''))}
  return <section aria-label="预判传球落点">
    <p className="py-2 text-sm font-bold">{lane.cut?'倒三角回传':'套边直塞'} · 看 7 号往哪冲，横拖卡位，松手截球。</p>
    <svg viewBox="0 0 500 310" className="w-full touch-none rounded-xl" aria-label="封堵接应路线"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);set(steer(e))}}
      onPointerMove={e=>{if(e.buttons)set(steer(e))}}
      onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))block(steer(e))}}
      onPointerCancel={()=>set(50)}>
      <Run lane={lane} phase={reduce ? .68:Math.min(.68,phase/110)} x={50}/>
      <ellipse cx={x*5} cy="218" rx="43" ry="15" fill="#dfff4b55" stroke="#ecff7d" strokeWidth="3"/>
    </svg>
    <div className="mt-2 grid grid-cols-3 gap-2">{[22,50,78].map(n=>
      <button key={n} className="btn-secondary min-h-12" onClick={()=>block(n)}>{laneName(n)}</button>)}</div>
  </section>
}

export function SwitchReplay({m,x,time}:{m:KeyMoment;x:number;time:number}){
  const lane=switchLane(m)!
  return <figure aria-label="截球复盘">
    <svg viewBox="0 0 500 310" className="w-full rounded-xl">
      <Run lane={lane} phase={time} x={x}/>
    </svg>
    <figcaption>{laneName(x)} · {Math.abs(x-lane.x)<=10?'截住传球':'接应人抢先了'}</figcaption>
  </figure>
}
