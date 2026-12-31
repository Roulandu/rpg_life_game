import {useState} from 'react'
import {channelStep,gradeLine,type KeyMoment} from '../../../domain'
import {PitchGrass} from './PitchGrass'
import {Athlete} from './PlayerFigure'
import {useKit} from './ReadPlay'
import {useWindup} from './KeeperRead'

type Props={moment:KeyMoment;id:string;awake:boolean;submit:(input:string)=>void}

function RunCaption({wing,wide,t}:{wing:number;wide:boolean;t:number}){
  return (
    <g aria-label="本步跑位">
      <path d={wing===1?'M10 12H174L160 50H10Z':'M326 12H490V50H340Z'} fill="#081a32"/>
      <text x={wing===1?88:410} y="39" textAnchor="middle" fontWeight="900" fill="#edff76" fontSize="22">
        {t<.32?'7 号启动':(wide?'7 号套边':'7 号内切')+((wide?wing:-wing)>0?' →':' ←')}
      </text>
    </g>
  )
}

function Shape({m,line,last}:{m:KeyMoment;line:number[];last?:number}) {
  const {phase,reduce}=useWindup(25)
  const {wide,wing}=channelStep(m,line)
  const t=reduce?1:Math.min(1,phase/64)
  const kit=useKit()
  const x=250+wing*(65+(wide?48:-54)*t)
  const y=142+t*49
  const off=250+wing*(124+(wide?52:-70)*t)
  const step=Math.sin(t*13)
  const lean=last===75?1:-1
  return <svg viewBox="0 0 500 310" className="w-full rounded-xl" role="img" aria-label="防守二打一">
    <PitchGrass near/>
    <path d="M0 292L80 162H420L500 292M146 310V286H354V310" fill="none" stroke="#f8fff2" strokeWidth="4"/>
    <path d="M250 56V285" stroke="#fff8" strokeDasharray="4 9" strokeWidth="3"/>
    <RunCaption wing={wing} wide={wide} t={t}/>
    <g aria-label="接应人跑动方向" opacity={Math.min(1,t*1.7)}>
      <g transform={'translate('+off+' '+(52+t*104)+') scale('+(wide?wing:-wing)+' 1)'}>
        <path d="M-33 -5H12V-17L39 0L12 17V5H-33Z" fill="#ebff5c" stroke="#0a1d2c" strokeWidth="3"/>
      </g>
    </g>
    <g aria-label="无球接应">
      <path d={'M'+(250+wing*124)+' 74L'+off+' '+(119+t*104)} stroke="#faffad" strokeWidth="3" strokeDasharray="6 8"/>
      <Athlete pose={{x:off,y:119+t*104,angle:wing*(wide?16:-16),stride:step,kick:0,shirt:7,color:kit.opponent,rival:true}}/>
    </g>
    <Athlete pose={{x,y,angle:wing*(wide?24:-21)*t,stride:-step,kick:.3,shirt:9,color:kit.opponent,rival:true}}/>
    <circle cx={x+wing*(wide?19:-16)*t} cy={y+5} r="9" fill="white" stroke="#092234" strokeWidth="3"/>
    <Athlete pose={{x:250+wing*(last?67+lean*56:52),y:264,angle:-wing*13,stride:.4,kick:0,shirt:kit.number,color:kit.color,rival:false}}/>
  </svg>
}

export function ChannelDuel({moment,id,awake,submit}:Props) {
  const [line,record]=useState<number[]>([])
  const marks=gradeLine(moment,line)
  function act(n:number) {
    const next=[...line,n]
    if(line.length>=5)return
    record(next)
    if(next.length===5)submit(id+'@'+next.join(',')+(awake?'!':''))
  }
  return <section aria-label="侧身跟防" className="my-2 text-sm">
    <p className="font-bold">二打一 · 第 {Math.min(5,line.length+1)} 步　守住 {marks.count} 次</p>
    <p className="py-1 text-xs">7 号套边就外压，往中间靠就封内线。守住四次，最后一步不能漏。</p>
    <Shape key={line.length} m={moment} line={line} last={line.at(-1)}/>
    <div className="mt-1 grid grid-cols-2 gap-2">
      <button className="btn-secondary min-h-12" onClick={()=>act(25)}>封住内线</button>
      <button className="btn-secondary min-h-12" onClick={()=>act(75)}>压向边路</button>
    </div>
    {!!line.length && <p role="status" className="mt-1">{marks.hits[line.length-1]?'拦住了，他在找另一条路。':line.at(-1)===25?'上一步他套边，你封了内线。':'上一步他内收，你压向边路。'}</p>}
  </section>
}

export function ChannelReplay({m,line,index}:{m:KeyMoment;line:number[];index:number}) {
  const hits=gradeLine(m,line).hits
  return <figure aria-label="卡位复盘">
    <Shape m={m} line={line.slice(0,index)} last={line[index]}/>
    <figcaption className="py-1 text-xs">第 {index+1} 步 · {line[index]===75?'外压':'封内线'} · {hits[index]?'守住':'失位'}　全程 {hits.filter(Boolean).length}/5</figcaption>
  </figure>
}
