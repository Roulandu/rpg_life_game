import {useRef,useState,type PointerEvent} from 'react'

type Touch = PointerEvent<SVGSVGElement>
function position(e:Touch){
  const rect=e.currentTarget.getBoundingClientRect()
  return (e.clientX-rect.x)/rect.width
}

function lane(x:number,cut:boolean){
  if(cut && x>.39 && x<.61) return 50
  return x<.5?22:78
}

function cue(x:number,cut:boolean){
  const side=x<50?'左':'右'
  if(!cut) return side+'晃 · 松手做假动作'
  return (x===50?'中路':side+'切')+' · 松手突破'
}

function turn(origin:number|undefined,x:number){
  if(!origin)return
  if(origin===20 && x>=.69)return 78
  if(origin===80 && x<=.31)return 22
}

export function useCutGesture(cut:boolean,take:(x:number,fake?:number)=>void,trace:(x?:number)=>void){
  const pivot=useRef<number|undefined>(undefined)
  const [fake,show]=useState<number>()
  const finger=useRef<number|undefined>(undefined)
  const [message,say]=useState('')
  function onPointerMove(e:Touch){
    if(finger.current!==e.pointerId) return
    const x=position(e)
    if(pivot.current===0 && Math.abs(x-.5)>=.19)pivot.current=x<.5?20:80
    const cutTo=turn(pivot.current,x)
    const target=cutTo??lane(x,cut)
    show(cutTo?pivot.current:undefined)
    trace(target)
    say(cutTo?(cutTo===78?'左晃右切':'右晃左切')+' · 松手突破':cue(target,cut))
  }
  function onPointerDown(e:Touch){
    if(finger.current!==undefined) return
    e.preventDefault()
    pivot.current=!cut && Math.abs(position(e)-.5)<=.15?0:undefined
    finger.current=e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    onPointerMove(e)
  }
  function onPointerUp(e:Touch){
    if(finger.current!==e.pointerId) return
    finger.current=undefined
    say('')
    show(undefined)
    const x=position(e)
    const combo=turn(pivot.current,x)
    take(combo??lane(x,cut),combo?pivot.current:undefined)
  }
  function cancel(e:Touch){
    if(finger.current!==e.pointerId) return
    finger.current=undefined
    show(undefined)
    trace()
    say(cut?'划动中断，请重新切入':'划动中断，请重新虚晃')
  }
  const events={onPointerDown,onPointerUp,onPointerMove,onPointerCancel:cancel,onLostPointerCapture:(e:Touch)=>{if(e.target===e.currentTarget)cancel(e)}}
  return {fake,message,events,reset:()=>say('')}
}
