import {usePracticeClock} from './PracticeClock'
import { useState } from 'react'

export function ContactRing({ delta, margin }: { delta:number; margin:number }) {
  const ready = Math.abs(delta) <= margin
  const r = 27 + Math.max(-5, Math.min(48, -delta * .88))
  return <g aria-label="触球时机环" data-ready={ready} fill="none">
    <circle r="28" stroke="#041d30" strokeWidth="9" opacity=".68"/>
    <circle r="28" stroke={ready?'#daff31':'#fff'} strokeWidth={ready?6:2.5} strokeDasharray={ready?'':'5 4'}/>
    <circle r={r} stroke={ready?'#faff72':'#daff31'} strokeWidth="3"/>
    {ready && <path d="M-47 0H-34M34 0H47M0 -47V-34" strokeWidth="7" stroke="#efff6f"/>}
  </g>
}

export function observeOnly(locked:boolean|undefined,manual?:number,reduce?:boolean){
  return !!locked && manual!=null && !reduce
}

function clockTime(manual:number|undefined,reduce:boolean|undefined,phase:number){
  return manual ?? (reduce ? 50 : phase)
}

function clockNote(locked:boolean|undefined,real:boolean){
  if(locked)return '定格选边，恢复后看准时机'
  return real?'实战读球 · 成功评分 +0.1，定格转辅助':'看球上的圈，合拢发亮时行动'
}

export function useReadClock(phase:number, reduce:boolean|undefined, challenge=false,freeze=false,options:{study:boolean;locked?:boolean;stop?:(v:boolean)=>void}={study:false}) {
  const {study,stop,locked}=options
  const [manual,set] = useState<number>()
  const [assisted,assist]=useState(false)
  const [scrub,enable]=useState(!freeze)
  const real=challenge && !assisted && !reduce
  const blind=study && !scrub
  const time = clockTime(manual,reduce,phase)
  function toggle() { stop?.(manual==null);assist(!locked);set(manual == null ? time : undefined) }
  const watch=observeOnly(locked,manual,reduce)
  const controls=watch?<button className="btn-secondary min-h-11 my-1" onClick={toggle}>恢复实时 · 看准再行动</button>:clockPanel({locked,manual,toggle,real,reduce,scrub,enable,time,set})
  const clock=usePracticeClock(watch,time,controls)
  return {...clock,real:real && !clock.adjusting,toggle,blind,stopped:manual!=null||reduce,hide:isHidden(real,blind,reduce,clock.adjusting)}
}

function isHidden(real:boolean,blind:boolean,reduce:boolean|undefined,adjusting:boolean){
  return !adjusting && (real||blind && !reduce)
}

interface Clock {
  locked?:boolean
  manual?:number; toggle:()=>void; real:boolean; reduce?:boolean
  scrub:boolean; enable:(on:boolean)=>void; time:number; set:(time:number)=>void
}

function clockPanel({locked,manual,toggle,real,reduce,scrub,enable,time,set}:Clock) {
  return <div className="flex items-center gap-2 my-1">
    {!reduce && <button className="btn-secondary min-h-11 shrink-0 text-xs" onClick={toggle}>
      {manual == null ? '定格读球' : '恢复实时'}
    </button>}
    {manual!=null && !scrub && <span className="text-xs">开启后拖动滑杆，调整触球时间</span>}
    {manual!=null && !scrub && <button className="btn-ghost min-h-11 shrink-0 text-xs" onClick={()=>enable(true)}>辅助调时</button>}
    {(scrub && manual != null) || reduce
      ? <input aria-label="调整触球时机" type="range" className="w-full min-w-0 accent-teal" value={time} onChange={e=>set(+e.target.value)}/>
      : manual!=null?null:<span className="text-xs text-muted">{clockNote(locked,real)}</span>}
  </div>
}
