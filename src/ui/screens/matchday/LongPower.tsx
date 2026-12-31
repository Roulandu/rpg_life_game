import {useEffect,useRef,useState,type PointerEvent} from 'react'

type Touch=PointerEvent<HTMLButtonElement>
type Charge={id:number;value:number;before:number;timer:number;side:number}
type Props={send:(x:number,power:number)=>void;aim:(side:number)=>void;set:(v:number)=>void;power:number}

function strength(ticks:number){
  const phase=Math.abs(40-(ticks%80))
  return 100-phase
}

function comment(power:number){
  if(power<70)return '不够远'
  if(power>94)return '会出界'
  return '越过逼抢'
}

function useCharge({send,aim,set,power}:Props){
  const active=useRef<Charge|undefined>(undefined)
  const [holding,show]=useState<number>()
  const suppress=useRef(false)
  useEffect(()=>()=>window.clearInterval(active.current?.timer),[])
  function start(e:Touch,side:number){
    if(active.current || e.button>0)return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    aim(side)
    show(side)
    suppress.current=false
    let ticks=0
    const timer=window.setInterval(()=>{
      const c=active.current
      if(!c || ++ticks<=10)return
      c.value=strength(ticks-10)
      set(c.value)
    },20)
    active.current={timer,id:e.pointerId,side,value:power,before:power}
  }
  function finish(e:Touch,release:boolean){
    const c=active.current
    if(!c || c.id!==e.pointerId)return
    window.clearInterval(c.timer)
    active.current=undefined
    suppress.current=true
    show(undefined)
    if(release)send(c.side,c.value)
    else set(c.before)
  }
  function tap(side:number,detail:number){
    if(!detail || !suppress.current)send(side,power)
    suppress.current=false
  }
  return {holding,start,finish,tap}
}

export function LongPower(props:Props){
  const {power,set,aim}=props
  const {holding,start,finish,tap}=useCharge(props)
  return <>
    <div className="mt-1 flex justify-between text-xs font-bold tabular-nums" aria-label="长传目标区">
      <span>力度 {power} · {comment(power)}</span>
      <span className="text-lime-300">目标 70–94</span>
    </div>
    <div className="relative flex min-h-12 items-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-2 h-3 rounded-full bg-slate-600">
        <div className="absolute inset-y-0 left-[70%] w-[24%] rounded-sm bg-lime-400"/>
        <span className="absolute -top-1 h-5 w-1 -translate-x-1/2 rounded bg-white ring-1 ring-black" style={{left:power+'%'}}/>
      </div>
      <input className="absolute inset-0 w-full cursor-pointer touch-none opacity-0 focus-visible:opacity-100"
        type="range" min="0" max="100" aria-label="解围力度" value={power} onChange={e=>set(+e.target.value)}/>
    </div>
    <div className="grid grid-cols-2 gap-2">{[24,76].map(x=>
      <button key={x} className="btn-secondary min-h-12 select-none touch-none" onFocus={()=>aim(x)}
        onPointerEnter={()=>{if(!holding)aim(x)}} onPointerDown={e=>start(e,x)} onPointerUp={e=>finish(e,true)}
        onPointerCancel={e=>finish(e,false)} onLostPointerCapture={e=>finish(e,false)} onClick={e=>tap(x,e.detail)}>
        {holding===x?'松手长传':'长传'}{x===24?'左':'右'}路
      </button>)}</div>
  </>
}
