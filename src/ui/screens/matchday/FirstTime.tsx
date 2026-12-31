import {gate} from './ShotDial'
import type {KeyMoment} from '../../../domain'
import {useMemo,useState} from 'react'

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

type Stamp={live:boolean;hint:string;beat:number;m:KeyMoment;id:string;fake:number}
export function FrameLabel({live,hint,beat,m,id,fake}:Stamp){
  const window=useMemo(()=>live?gate(m,id,fake):undefined,[m,id,fake,live])
  if(!live)return null
  return <span className="block w-full text-xs tabular-nums">门将{hint} · {beat}
    {window && <span className="relative mx-auto my-1 block h-1.5 w-4/5 rounded bg-slate-950/30"
      aria-label="确认键时机条" data-window={window.start+'–'+window.end} data-beat={beat}>
      <span className="absolute inset-y-0 rounded bg-slate-800" style={{left:window.start+'%',width:window.end-window.start+'%'}}/>
      <span className="absolute -top-0.5 h-2.5 w-1 -translate-x-1/2 bg-white ring-1 ring-slate-900" style={{left:beat+'%'}}/>
    </span>}
  </span>
}
