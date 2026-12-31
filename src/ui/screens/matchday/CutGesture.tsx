import {useRef,useState,type PointerEvent} from 'react'

type Touch = PointerEvent<SVGSVGElement>
function lane(e:Touch,cut:boolean){
  const rect=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-rect.x)/rect.width
  if(cut && x>.39 && x<.61) return 50
  return x<.5?22:78
}

function cue(x:number,cut:boolean){
  const side=x<50?'左':'右'
  if(!cut) return side+'晃 · 松手做假动作'
  return (x===50?'中路':side+'切')+' · 松手突破'
}

export function useCutGesture(cut:boolean,take:(x:number)=>void,trace:(x?:number)=>void){
  const finger=useRef<number|undefined>(undefined)
  const [message,say]=useState('')
  function onPointerMove(e:Touch){
    if(finger.current!==e.pointerId) return
    const target=lane(e,cut)
    trace(target)
    say(cue(target,cut))
  }
  function onPointerDown(e:Touch){
    if(finger.current!==undefined) return
    finger.current=e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    onPointerMove(e)
  }
  function onPointerUp(e:Touch){
    if(finger.current!==e.pointerId) return
    finger.current=undefined
    say('')
    take(lane(e,cut))
  }
  function cancel(e:Touch){
    if(finger.current!==e.pointerId) return
    finger.current=undefined
    trace()
    say(cut?'划动中断，请重新切入':'划动中断，请重新虚晃')
  }
  const events={onPointerDown,onPointerUp,onPointerMove,onPointerCancel:cancel,onLostPointerCapture:cancel}
  return {message,events,reset:()=>say('')}
}
