import {LaneButtons} from './LaneButtons'
import {ConfirmCover,ManualMark} from './HoldLine'
import {useState} from 'react'

type Props={focus?:(slow:boolean)=>void;clock?:React.ReactNode;signal?:string;arm?:(n:number)=>void;watch?:boolean;take:(x:number)=>void;labels:string[];keeper?:boolean}

function manualCue(side:number,labels:string[]){
  return labels[side===30?0:1].replace('扑向','扑')
}

export function DirectionLock({focus,clock,signal,watch,take,labels,keeper,arm}:Props){
  const [side,set]=useState<number>()
  function act(x:number){
    if(watch)return set(x)
    if(side && x!==side)return set(undefined)
    take(x)
  }
  const waiting=watch && !keeper
  return <>
    <LaneButtons focus={focus} act={act} take={take} side={side} watch={watch} keeper={keeper} labels={labels}/>
    {clock}
    {waiting && <p className="my-1 text-center text-xs text-muted">出脚键原位保留 · 恢复后启用</p>}
    {!watch && side && <ManualMark side={side-50} signal={signal} action={manualCue(side,labels)}/>}
    <ConfirmCover reserve={waiting} side={side?(side-50)/20:0} arm={watch?arm:undefined}/>
  </>
}
