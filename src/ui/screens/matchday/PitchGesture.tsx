import {GloveView} from './GloveView'
import {PitchFocus,type FocusClock} from './PitchFocus'
import {useRef,useState,type ReactNode,type PointerEvent} from 'react'

type Props={gloves?:boolean;clock?:FocusClock;children:ReactNode;commit:(right:boolean)=>void;track?:(side:number)=>void}
type Start={clock?:FocusClock;id:number;x:number;y:number}
type Drag=PointerEvent<HTMLDivElement>

function direction(start:Start,e:Drag) {
  const dx=e.clientX-start.x
  return Math.abs(dx)>=Math.max(21,Math.abs(e.clientY-start.y)*.42)?Math.sign(dx):0
}

export function PitchGesture({children,commit,track,clock,gloves}:Props) {
  const start=useRef<Start|undefined>(undefined)
  const [side,set]=useState(0)
  const [active,show]=useState(false)
  function hold(e:Drag) {
    if(start.current || e.button>0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    start.current={clock,id:e.pointerId,x:e.clientX,y:e.clientY}
    clock?.focus(true)
    show(true)
  }
  function follow(e:Drag) {
    if(!start.current || e.pointerId!==start.current.id) return
    const dir=direction(start.current,e)
    set(dir)
    track?.(dir)
  }
  function release(e:Drag,submit=false) {
    if(!start.current || e.pointerId!==start.current.id) return
    const dir=direction(start.current,e)
    start.current.clock?.focus(false)
    start.current=undefined
    show(false)
    set(0)
    if(submit && dir) commit(dir>0)
    else track?.(0)
  }
  return <div className="relative select-none touch-none" aria-label="滑动选边，松手行动"
    onPointerDown={hold} onPointerMove={follow} onPointerUp={e=>release(e,true)}
    onPointerCancel={e=>release(e)} onLostPointerCapture={e=>{if(e.target===e.currentTarget)release(e)}}>
    {children}
    {gloves && <GloveView side={side}/>}
    {clock && !active && <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-slate-950/80 px-2 py-1 text-xs font-bold text-white">按住减速 · 划向一侧</span>}
    {active && clock && <PitchFocus clock={clock} side={side}/>}
    {active && !clock && <div className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-center">
      <span className="rounded-md bg-slate-950/90 px-3 py-1 text-xs font-black text-lime-200">
        {side ? (side<0?'← 左侧':'右侧 →')+' · 松手行动' : '向左或右划 · 收回取消'}
      </span>
    </div>}
  </div>
}
