import {useEffect,useRef,useState} from 'react'
import type {KeyMoment} from '../../../domain'

type Props={moment:KeyMoment;id:string;awake:boolean;submit:(s:string)=>void}
type Timing={beat:number;timing:number;paused?:boolean}

/** 自动只接管起跳时机。玩家仍然承担选错方向的后果。 */
export function useCover({moment,id,awake,submit}:Props,{beat,timing,paused}:Timing) {
  const [side,set]=useState<number>()
  const last=useRef(beat)
  const expired=useRef(false)
  const fired=useRef(false)
  const enabled=moment.id.includes(':cinema:') && !paused
  useEffect(()=>{
    if(beat<last.current)expired.current=false
    last.current=beat
    if(!enabled)return
    if(!side || fired.current || expired.current || beat<timing)return
    fired.current=true
    submit(id+'@'+[50+20*side,57,65,timing,50].join(',')+(awake?'!':''))
  },[awake,beat,enabled,id,side,submit,timing])
  function mark(n?:number) {
    expired.current=beat>timing
    set(n)
  }
  const controls=enabled && <CoverButtons side={side} mark={mark} late={beat>timing}/>
  return {controls,mark,shift:side??0,active:enabled && side!==undefined}
}

export function ConfirmCover({side,arm,reserve}:{side:number;arm?:(side:number)=>void;reserve?:boolean}){
  if(!arm || (!side && !reserve))return null
  return <><p className="mt-2 text-xs text-accent">{side?'仍是手动 · 恢复后亲自出手':'先选方向，再决定是否交给辅助'}</p><button disabled={!side} className="btn-secondary min-h-11 w-full mt-1 text-xs" onClick={()=>arm(side)}>
    自动把握时机 · {side?(side<0?'左侧':'右侧'):'等待选边'}　无实时加分
  </button></>
}

export function ManualMark({side,action,signal}:{side:number;action:string;signal?:string}){
  if(!side)return null
  return <p className="my-1 text-center text-sm font-bold text-accent">手动 · 已选{side<0?'左':'右'}侧 · {signal??'看准再按「'+action+'」'}</p>
}

export function releaseHint(hidden:boolean,delta:number,ready:boolean,action:string){
  if(hidden)return
  if(ready)return '现在'+action+'！'
  return delta<0?'等来球':'等下一轮 · 保持选边'
}

function CoverButtons({side,mark,late}:{side?:number;mark:(n?:number)=>void;late:boolean}) {
  if(side===undefined)return <button className="min-h-11 btn-ghost text-xs" onClick={()=>mark(0)}>预判选边</button>
  return <section className="my-1 text-sm" aria-label="站位预判">
    <p role="status" className="py-1 text-xs font-bold text-accent">
      {late?'等下一轮起脚，可以换边。':side?'已压向'+(side<0?'左':'右')+'侧，起脚前还能换边。':'你来选边，自动把握时机，不加实时奖励。'}
    </p>
    <div className="grid grid-cols-3 gap-1">
      <button className="btn-secondary min-h-12 aria-pressed:bg-lime-300 aria-pressed:text-slate-950" aria-pressed={side===-1} onClick={()=>mark(-1)}>预守左侧</button>
      <button className="btn-ghost min-h-12" onClick={()=>mark()}>取消预判</button>
      <button className="btn-secondary min-h-12 aria-pressed:bg-lime-300 aria-pressed:text-slate-950" aria-pressed={side===1} onClick={()=>mark(1)}>预守右侧</button>
    </div>
  </section>
}

export function CoverTrace({side}:{side:number}) {
  if(!side)return null
  return <svg aria-label="我的封堵范围" viewBox="0 0 500 280" className="absolute inset-0 pointer-events-none h-full w-full">
    <path d={side<0?'M0 280V90L241 280Z':'M500 280V90L259 280Z'} fill="#dbff5033"/>
    <path d={'M250 270l'+side*152+' -94m'+(-side*41)+' 5l'+side*41+' -5v39'} fill="none" stroke="#dfff53" strokeWidth="7"/>
  </svg>
}
