import {useRef,useState,type PointerEvent} from 'react'
import {swipePower} from './ShootConfirm'
import './quickStrike.css'

type Point={x:number;y:number}
type Start={distance?:number;x:number;y:number;power:number;quick:boolean;pointer:number}
type Event=PointerEvent<SVGSVGElement>
type Actions={
  distance?:number
  power:number;change:(n:number)=>void;quick:boolean;staged:boolean;watch:boolean
  focus:(slow:boolean)=>void;freeze:(t?:number)=>void;beat:number
  kick:(point:Point,power:number)=>void;aim:(point:Point)=>void
}

function local(e:Event){
  const box=e.currentTarget.getBoundingClientRect()
  return {x:(e.clientX-box.left)/box.width*500,y:(e.clientY-box.top)/box.height*280}
}

function bound(n:number){return Math.min(100,Math.max(0,Math.round(n)))}

function locate({x,y}:Point) {
  return {x:bound(36+(x-40)/15),y:bound(8+(y-38)/7)}
}

function prepare(e:Event,o:Actions):Start{
  const {x,y}=local(e)
  const quick=o.quick && Math.hypot(x-250,y-236)<=43
  return {x:e.clientX,y:e.clientY,power:o.power,pointer:e.pointerId,quick,distance:o.distance}
}

// 特殊射法的预设力度对应从球心到建议落点的距离，仍可划短或划过头。
function strength(a:Start,length:number,width:number){
  if(!a.quick || !a.distance || width<=0)return swipePower(length,width,a.power)
  return bound(a.power+(length/width-a.distance)*83)
}

function flight(a:Start,e:Event){
  const {width}=e.currentTarget.getBoundingClientRect()
  const length=Math.hypot(e.clientX-a.x,e.clientY-a.y)
  const power=strength(a,length,width)
  const target=local(e)
  return {target,power,point:locate(target)}
}

export function useQuickStrike(o:Actions){
  const start=useRef<Start|undefined>(undefined)
  const [drag,move]=useState<ReturnType<typeof flight> & {quick:boolean}>()
  function down(e:Event){
    if(o.watch || start.current)return
    const a=start.current=prepare(e,o)
    e.currentTarget.setPointerCapture(e.pointerId)
    if(a.quick)o.focus(true)
    else o.freeze(o.beat)
    move({...flight(a,e),quick:a.quick})
  }
  function track(e:Event){
    const a=start.current
    if(a?.pointer!==e.pointerId)return
    const path=flight(a,e)
    if(o.staged)o.change(path.power)
    move({...path,quick:a.quick})
  }
  function stop(e:Event,cancel=false){
    const a=start.current
    if(a?.pointer!==e.pointerId)return
    start.current=undefined
    o.focus(false)
    move(undefined)
    const {target,point,power}=flight(a,e)
    if(cancel || (a.quick && target.y>181)){
      o.freeze(undefined)
      o.change(a.power)
      return
    }
    if(a.quick)return o.kick(point,power)
    if(o.staged)o.change(power)
    o.aim(point)
  }
  const cancel=(e:Event)=>stop(e,true)
  return {drag,events:{onPointerDown:down,onPointerMove:track,onPointerUp:(e:Event)=>stop(e),onPointerCancel:cancel,onLostPointerCapture:cancel}}
}

function hint({x,y}:Point){
  if(y>181)return '收回取消'
  if(x<40 || x>460 || y<38 || y>157)return '门框外'
  return '松手打'+(x<183?'左角':x>317?'右角':'中路')
}

export function Crosshair({drag,enabled}:{enabled:boolean;drag?:ReturnType<typeof flight> & {quick:boolean}}){
  if(!enabled || (drag && !drag.quick))return null
  if(!drag)return <g aria-label="按住足球直接划射" stroke="#e0ff5c" strokeWidth="3" fill="none">
    <circle cx="250" cy="236" r="32" strokeDasharray="36 14"/>
    <path d="M237 197L250 187L263 197"/>
  </g>
  const {target,power}=drag
  const {x,y}=target
  const call=hint(target)
  const color=call.startsWith('松手')?'#dcff53':'#ffb25e'
  return <g aria-label="划射准星" className="pointer-events-none">
    <path d={'M250 236L'+x+' '+y} stroke={color} strokeWidth="8" opacity=".6"/>
    <g transform={'translate('+x+' '+y+')'} stroke={color} fill="none" strokeWidth="4">
      <circle r="21"/><path d="M0 -32V-11M0 11V32M-32 0H-11M11 0H32"/>
    </g>
    <g transform="translate(292 204)">
      <path d="M0 0H198L180 53H0Z" fill="#031322" stroke={color}/>
      <text x="10" y="30" fontSize="21" fontWeight="900" fill={color}>{call} · {power}</text>
      <rect x="10" y="39" width={power*1.6} height="6" fill={color}/>
    </g>
  </g>
}
