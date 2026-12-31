import {useState,useRef,type PointerEvent} from 'react'
import {curveOffset,passBend,type KeyMoment} from '../../../domain'
import {useReceiver} from './ShotFinish'
import {displayName} from '../../../domain'

type Drag=PointerEvent<SVGSVGElement>
function at(e:Drag){
  const r=e.currentTarget.getBoundingClientRect()
  return {x:(e.clientX-r.left)*100/r.width,y:(e.clientY-r.top)*100/r.height}
}

export function useBend(m:KeyMoment) {
  const [arc,set]=useState(0)
  const [pinned,pin]=useState(false)
  const enabled=m.id.includes(':cinema:') && m.kind!=='save'
  const active=useRef(false)
  const trail=useRef(0)
  function start(e:Drag) {
    const p=at(e)
    active.current=enabled && p.y>68 && Math.abs(p.x-50)<20 && !pinned
    trail.current=0
    if(!pinned)set(0)
  }
  function move(e:Drag) {
    if(!active.current)return
    const {x,y}=at(e)
    if(y<50 || y>77)return
    const raw=Math.max(0,Math.round(Math.abs(x-50)-26*(85-y)/45))
    if(raw>trail.current) {
      trail.current=raw
      set(raw>10?Math.min(46,raw):0)
    }
  }
  function toggle(){pin(!pinned);set(pinned?0:25)}
  const controls=enabled && <div className="flex items-center gap-2">
    <button className="btn-ghost min-h-11 shrink-0 text-xs" aria-pressed={pinned} onClick={toggle}>{pinned?'恢复直传':'弧线绕传'}</button>
    {pinned?<input type="range" className="min-w-0 flex-1" aria-label="绕传弧度" min="8" max="46" value={arc} onChange={e=>set(+e.target.value)}/>:
      <span className="text-xs text-muted">从球向边线划弧，再收回到队友脚下。</span>}
    {arc>0 && <b className="text-xs text-accent">{arc}</b>}
  </div>
  return {start,move,controls,arc,curve:(x:number)=>50+(x<50?-arc:arc)}
}

export function ReceiverLabel({right,swapped=false}:{right:boolean;swapped?:boolean}) {
  const player=useReceiver(right!==swapped)
  if(!player)return null
  return <span className="block truncate text-xs font-normal" aria-label={(right?'右':'左')+'路接应人'}>
    {player.number}号 {displayName(player)}
  </span>
}

function firstExit(x:number,curve:number){
  const c=Math.abs(curve-50)
  const b=4*c+Math.abs(x-50)
  return 100/(b+Math.sqrt(Math.max(0,b*b-800*c)))
}

export function route(m:KeyMoment,x:number,curve:number,side:number) {
  const bend=passBend(m,{x,curve},side)
  if(!bend)return
  const shift=(t:number)=>curveOffset(t,curve)*5
  const goal=x*5
  return {bend,shift,goal,stop:bend.out?firstExit(x,curve):1,mid:(250+goal)/2+shift(.5)*2}
}

export function ArcPath({arc,y}:{arc:ReturnType<typeof route>;y:number}) {
  if(!arc)return null
  const d='M250 265Q'+arc.mid+' '+(265+y)/2+' '+arc.goal+' '+y
  return <path aria-label="外旋球路" d={d} fill="none" stroke={arc.bend.out?'#ff8a6b':'#edff72'}
    strokeWidth="5" strokeDasharray="10 6"/>
}
