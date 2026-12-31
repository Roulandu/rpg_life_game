import {useRef,useState,type PointerEvent} from 'react'

type Props={
  labels:string[];side?:number;watch?:boolean;keeper?:boolean
  act:(x:number)=>void;take:(x:number)=>void;focus?:(slow:boolean)=>void
}
type Drag=PointerEvent<HTMLButtonElement>
type Finger={id:number;origin:number;start:number;middle:number}

function destination(f:Finger,x:number){
  if(Math.abs(x-f.start)<14)return f.origin
  return x<f.middle?30:70
}

function useLaneDrag({focus,watch,take,act}:Props){
  const finger=useRef<Finger|undefined>(undefined)
  const consumed=useRef(false)
  const [preview,show]=useState<number>()
  function hold(e:Drag,x:number){
    if(watch || finger.current || e.button>0)return
    const rect=e.currentTarget.parentElement!.parentElement!.getBoundingClientRect()
    finger.current={id:e.pointerId,origin:x,start:e.clientX,middle:rect.left+rect.width/2}
    e.currentTarget.setPointerCapture?.(e.pointerId)
    consumed.current=false
    focus?.(true)
  }
  function move(e:Drag){
    const f=finger.current
    if(!f || f.id!==e.pointerId)return
    show(destination(f,e.clientX))
  }
  function finish(e:Drag,release:boolean){
    const f=finger.current
    if(!f || f.id!==e.pointerId)return
    finger.current=undefined
    show(undefined)
    focus?.(false)
    consumed.current=true
    if(!release || watch)return
    const end=destination(f,e.clientX)
    if(Math.abs(e.clientX-f.start)>=14)take(end)
    else act(f.origin)
  }
  function click(x:number,detail:number){
    if(!detail || !consumed.current)act(x)
    consumed.current=false
  }
  return {preview,hold,move,finish,click}
}

function label(p:Props,x:number,i:number){
  const value=p.labels[i]
  if(p.keeper && p.watch)return '预选'+(i?'右':'左')+'侧'
  if(!p.side || p.watch)return value
  return x===p.side?'现在'+value.replace('扑向','扑'):'换边'
}

export function LaneButtons(props:Props){
  const {watch,keeper,side,act}=props
  const hand=useLaneDrag(props)
  const paused=watch && !keeper
  return <div aria-label="固定出手区" className="mt-2 grid grid-cols-2 gap-2">
    {[30,70].map((x,i)=>{
      const chosen=(hand.preview??side)===x
      return <div key={x} className="lane-key" data-reading={paused||undefined}>
        <button type="button" aria-pressed={chosen} disabled={paused}
          className={(chosen && !watch?'btn-primary':'btn-secondary')+' touch-none select-none min-h-12 w-full px-1 text-sm aria-pressed:ring-2 aria-pressed:ring-lime-300'}
          onPointerDown={e=>hand.hold(e,x)} onPointerMove={hand.move}
          onPointerUp={e=>hand.finish(e,true)} onPointerCancel={e=>hand.finish(e,false)}
          onLostPointerCapture={e=>hand.finish(e,false)} onClick={e=>hand.click(x,e.detail)}>
          {hand.preview===x?'松手'+props.labels[i]:label(props,x,i)}
        </button>
        {paused && <button type="button" aria-pressed={chosen} className="lane-pick" onClick={()=>act(x)}>
          预选{i?'右':'左'}侧
        </button>}
      </div>
    })}
  </div>
}
