import {type PointerEvent} from 'react'
import type {passLane} from '../../../domain'

type Lane=ReturnType<typeof passLane>
export type Held={beat:number;x:number;cancel?:boolean;pitch?:boolean}

export function movePass(e:PointerEvent<HTMLButtonElement>,beat:number){
  const r=e.currentTarget.parentElement!.getBoundingClientRect()
  const cancel=e.clientY<r.top-12 || e.clientY>r.bottom+12
  return {beat,x:e.clientX<r.left+r.width/2?24:76,cancel}
}

export function targetHint(held?:Held,lane?:Lane){
  if(!held)return '按住锁定防线，左右滑动改线，松手出球。'
  if(held.cancel)return '松手取消 · 左右滑开继续选边'
  const aim='已锁定防线 · 瞄准'+(held.x<50?'左路':'右路')
  if(!lane)return aim
  if(lane.closes)return aim+'，两路被封，收回取消'
  const blocked=(held.x<50?-1:1)===lane.side
  return aim+'。中卫封'+lane.blocked+'，'+(blocked?'滑向'+lane.open+'路改线':lane.open+'路有空当')
}

export function laneHint(lane:Lane,x:number,held?:Held,arc=0){
  if(!held)return lane.pair && lane.closes?'夹击中 · 按住锁定':'按住锁定 · 留意回追'
  if(held.cancel)return '松手取消'
  if(lane.closes)return '两路被封'
  if(arc)return held.x===x?'弧线出球':'滑动改线'
  if((x<50?-1:1)===lane.side)return '直传被封'
  return held.x===x?'松手传球':'空当 · 滑到这里'
}

function waiting(lane:Lane,beat:number,fixed:boolean){
  if(!lane.closes)return '现在可传'
  if(fixed)return '两路都被封'
  return beat<lane.from?'等他拉开':'等下一次跑位'
}

function escapeHint(fixed:boolean,held?:Held){
  if(held)return held.pitch?'滑回脚下取消':'上滑取消'
  return fixed?'点继续跑动':''
}

export function PassWindow({lane,beat,fixed,held}:{lane:Lane;beat:number;fixed:boolean;held?:Held}){
  if(!lane.pair)return null
  return <div className="mb-1 text-xs font-bold" aria-label="双人封锁出球时机">
    <div className="flex justify-between">
      <span>双人封锁 · 出球区间 {lane.from}–{lane.until}　当前 {beat}</span>
      <b className="text-accent">{waiting(lane,beat,fixed)}{lane.closes && ' '+escapeHint(fixed,held)}</b>
    </div>
    <div className="relative my-2 h-2 rounded bg-slate-700">
      <b className="absolute h-full rounded bg-lime-400" style={{left:lane.from+'%',right:100-lane.until+'%'}}/>
      <b className="absolute -top-1 h-4 w-1 bg-white ring-1 ring-black" style={{left:beat+'%'}}/>
    </div>
  </div>
}

export function WingHint({x,lane}:{x:number;lane:Lane}){
  const ready=(x<50?-1:1)!==lane.side
  return <small className="block font-bold">{ready?'可接 · 现在出球':'被封 · '+lane.open+'翼可接'}</small>
}
