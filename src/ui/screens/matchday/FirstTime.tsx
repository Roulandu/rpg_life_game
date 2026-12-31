import {useState} from 'react'

export function useStrikeFrame(current:number) {
  const [locked,lock]=useState<number>()
  const [direct,set]=useState(false)
  const cancel=()=>lock(undefined)
  const press={onPointerDown:()=>lock(current),onPointerLeave:cancel,onPointerCancel:cancel}
  const switcher=<button className="btn-secondary min-h-11 px-2 text-xs" aria-pressed={direct} onClick={()=>set(!direct)}>
    {direct?'切回预瞄':'一触射门'}
  </button>
  return {direct,beat:locked??current,press,switcher}
}

export function FrameLabel({live,hint,beat}:{live:boolean;hint:string;beat:number}){
  if(!live)return null
  return <span className="text-xs tabular-nums">门将{hint} · {beat}</span>
}
