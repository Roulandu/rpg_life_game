import {useState,type ReactNode} from 'react'

function Scrub({beat,set}:{beat:number;set:(value?:number)=>void}){
  return <div className="w-full py-1">
    <div className="flex items-center justify-between text-xs font-bold">
      <span>锁定第 {beat} 格 · 按方向行动</span>
      <button className="btn-ghost min-h-11" onClick={()=>set()}>返回定格</button>
    </div>
    <input type="range" min={0} max={100} className="w-full h-9 accent-teal" value={beat}
      aria-label="辅助拖动时机" onChange={e=>set(+e.target.value)}/>
  </div>
}

export function usePracticeClock(paused:boolean|undefined,time:number,controls:ReactNode){
  const [frame,set]=useState<number>()
  if(!paused)return {time,controls,watch:false,adjusting:false}
  if(frame!=null)return {time:frame,watch:false,adjusting:true,controls:<Scrub beat={frame} set={set}/>}
  const panel=<div className="flex flex-wrap items-center gap-1">
    {controls}
    <button className="btn-ghost min-h-11 text-xs" onClick={()=>set(time)}>辅助拖动 · 无实时加分</button>
  </div>
  return {time,watch:true,controls:panel,adjusting:false}
}
