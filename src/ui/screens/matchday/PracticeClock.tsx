import {ReadModeMenu} from './ReadModeMenu'
import {useState,type ReactNode} from 'react'

export function FrameSlider({beat,set,label}:{beat:number;set:(value:number)=>void;label:string}){
  return <div className="w-full py-1">
    <div className="flex items-center gap-2">
      <button aria-label="后退一格" className="btn-secondary min-h-11 min-w-11" onClick={()=>set(Math.max(0,beat-1))}>−</button>
      <input type="range" min={0} max={100} className="min-w-0 flex-1 h-11 touch-none accent-teal" value={beat}
        aria-label={label} aria-valuetext={'第 '+beat+' 格'} onChange={e=>set(+e.target.value)}/>
      <button aria-label="前进一格" className="btn-secondary min-h-11 min-w-11" onClick={()=>set(Math.min(100,beat+1))}>＋</button>
    </div>
    <div className="flex items-center justify-between text-xs font-bold">
      <button className="btn-ghost min-h-11" onClick={()=>set(0)}>回到起点</button>
      <span>第 {beat} 格 / 100</span>
    </div>
  </div>
}

function Scrub({beat,set}:{beat:number;set:(value?:number)=>void}){
  return <div className="w-full py-1">
    <div className="flex items-center justify-between text-xs font-bold">
      <span>锁定第 {beat} 格 · 按方向行动</span>
      <button className="btn-ghost min-h-11" onClick={()=>set()}>返回定格</button>
    </div>
    <FrameSlider label="辅助拖动时机" beat={beat} set={set}/>
  </div>
}

export function usePracticeClock(paused:boolean|undefined,time:number,controls:ReactNode,showMode=false){
  const [frame,set]=useState<number>()
  if(!paused)return {time,controls:showMode?<>{controls}<ReadModeMenu/></>:controls,watch:false,adjusting:false}
  if(frame!=null)return {time:frame,watch:false,adjusting:true,controls:<Scrub beat={frame} set={set}/>}
  const panel=<div className="practice-panel flex flex-wrap items-center gap-1">
    {controls}
    <ReadModeMenu/>
    <button className="btn-ghost min-h-11 text-xs" onClick={()=>set(time)}>辅助拖动 · 无实时加分</button>
  </div>
  return {time,watch:true,controls:panel,adjusting:false}
}
