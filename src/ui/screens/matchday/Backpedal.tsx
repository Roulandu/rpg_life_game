import {switchLane} from '../../../domain'
import {SwitchIntercept,SwitchReplay} from './SwitchIntercept'
import {ChannelDuel,ChannelReplay} from './ChannelDuel'
import {useState,type PointerEvent} from 'react'
import {markLine,gradeLine,type KeyMoment} from '../../../domain'
import {useKit} from './ReadPlay'
import {Athlete} from './PlayerFigure'
import {PitchGrass} from './PitchGrass'
import {useFlight} from './useFlight'

type Field={moment:KeyMoment;line:number[];cursor:number;index:number}
const row=(i:number)=>82+i*49

function Trail({moment,line,cursor,index}:Field) {
  const route=markLine(moment)
  const kit=useKit()
  const marks=gradeLine(moment,line)
  const x=route[index]*5
  const sign=x>250?1:-1
  const y=row(index)
  return <>
    <PitchGrass near/>
    <path d="M0 308H500M34 308L113 145H387L466 308M165 329V310H335V329"
      fill="none" stroke="white" strokeWidth="4"/>
    <path d="M250 45V306" fill="none" stroke="#fff8" strokeDasharray="7 9" strokeWidth="3"/>
    <polyline points={route.map((n,i)=>[5*n+Math.sign(n-50)*51,row(i)-21].join(',')).join(' ')}
      stroke="#ff864d" strokeDasharray="9 6" strokeWidth="5" fill="none"/>
    {route.map((n,i)=><Zone key={i} x={n*5} y={row(i)} now={i===index} hit={marks.hits[i]} sampled={line[i]}/>)}
    <polyline points={line.map((n,i)=>[5*n,row(i)].join(',')).join(' ')} stroke="#8ff9fb" strokeWidth="5" fill="none"/>
    <Athlete pose={{x:x+sign*51,y:y-21,shirt:9,color:kit.opponent,angle:sign*16,stride:Math.sin(index*4),kick:.5,rival:true}}/>
    <circle cx={x+sign*70} cy={y-15} r="9" fill="white" stroke="#051a2e" strokeWidth="3"/>
    <Athlete pose={{x:cursor*5,y:y+14,shirt:kit.number,color:kit.color,angle:sign*-18,stride:Math.cos(index*4),kick:0,rival:false}}/>
  </>
}

function Zone({x,y,now,hit,sampled}:{x:number;y:number;now:boolean;hit:boolean;sampled?:number}){
  const color=now?'#edff50':'#ddfffe'
  return <g opacity={now?1:.66}>
    <ellipse cx={x} cy={y} rx="42" ry="14" stroke={color} fill={color} fillOpacity=".24" strokeWidth="3"/>
    {sampled!=null && <circle cx={sampled*5} cy={y} r="8" stroke="#081f2b" strokeWidth="2" fill={hit?'#affe56':'#ff583b'}/>}
  </g>
}

function location(e:PointerEvent<SVGSVGElement>){
  const rect=e.currentTarget.getBoundingClientRect()
  const x=Math.min(96,Math.max(4,Math.round((e.clientX-rect.left)*100/rect.width)))
  const y=(e.clientY-rect.top)*330/rect.height
  return {x,y}
}

type Props={moment:KeyMoment;id:string;awake:boolean;submit:(input:string)=>void}
export function Backpedal(props:Props){
  if(switchLane(props.moment))return <SwitchIntercept {...props}/>
  return props.moment.id.includes(':cinema:')?<ChannelDuel {...props}/>:<TraceDuel {...props}/>
}

function TraceDuel({moment,id,awake,submit}:Props){
  const [line,record]=useState<number[]>([])
  const [x,move]=useState(50)
  const index=Math.min(4,line.length)
  const marks=gradeLine(moment,line)
  function take(n:number) {
    if(line.length>=5)return
    const data=[...line,n]
    record(data)
    if(data.length===5)submit(id+'@'+data.join(',')+(awake?'!':''))
  }
  function follow(e:PointerEvent<SVGSVGElement>){
    const point=location(e)
    move(point.x)
    if(Math.abs(point.y-row(index))<=31)take(point.x)
  }
  return <section className="my-2" aria-label="侧身跟防">
    <p className="text-sm font-bold">守住内线 · {index+1}/5　已跟住 {marks.count} 步</p>
    <p className="text-xs my-2">从上往下沿亮圈滑动，也可逐个点。封住最后一步，至少跟住四步。</p>
    <svg className="w-full touch-none rounded-xl" role="img" aria-label="内线跟防" viewBox="0 0 500 330"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);follow(e)}}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))follow(e)}}>
      <Trail moment={moment} line={line} cursor={x} index={index}/>
    </svg>
    <div className="flex items-center gap-2">
      <input aria-label="横移站位" type="range" min="4" max="96" className="min-h-11 w-0 flex-1" value={x} onChange={e=>move(+e.target.value)}/>
      <button className="btn-secondary min-h-11" onClick={()=>take(x)}>{index===4?'封住内线':'跟住这一步'}</button>
    </div>
  </section>
}

export function MarkReplay({moment,id}:{moment:KeyMoment;id:string}){
  const time=useFlight()
  const line=id.split('@')[1].replace(/!$/,'').split(',').map(Number)
  if(switchLane(moment))return <SwitchReplay m={moment} time={time} x={line[0]}/>
  const index=Math.min(4,Math.floor(time*5))
  const marks=gradeLine(moment,line)
  if(moment.id.includes(':cinema:'))return <ChannelReplay m={moment} line={line} index={index}/>
  return <figure aria-label="卡位复盘">
    <svg className="w-full rounded-xl" viewBox="0 0 500 330">
      <Trail moment={moment} line={line.slice(0,index+1)} cursor={line[index]} index={index}/>
    </svg>
    <figcaption className="text-sm font-bold">跟住 {marks.count}/5 · {marks.success?'对手被挤向边线':'内线被突破'}</figcaption>
  </figure>
}
