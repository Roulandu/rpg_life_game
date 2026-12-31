import {ConfirmCover,ManualMark} from './HoldLine'
import {useState} from 'react'

type Props={signal?:string;arm?:(n:number)=>void;watch?:boolean;take:(x:number)=>void;labels:string[];keeper?:boolean}

export function DirectionLock({signal,watch,take,labels,keeper,arm}:Props){
  const [side,set]=useState<number>()
  if(!watch && side)return <><ManualMark side={side-50} signal={signal} action={labels[side===30?0:1].replace('扑向','扑')}/><div className="flex gap-2">
    <button className="btn-ghost min-h-12" onClick={()=>set(undefined)}>换边</button>
    <button className="btn-primary min-h-12 flex-1" onClick={()=>take(side)}>现在{labels[side===30?0:1].replace('扑向','扑')}</button>
  </div></>
  return <><div className="grid grid-cols-2 gap-2">
    {[30,70].map((x,i)=><div className="flex flex-col" key={x}>
      {watch && <button className="btn-secondary min-h-12 aria-pressed:bg-teal/30" aria-pressed={side===x}
        onClick={()=>set(x)}>预选{x===30?'左':'右'}侧</button>}
      {(!watch || !keeper) && <button disabled={watch} onClick={()=>take(x)}
        className={watch?'text-xs text-muted mt-1':'btn-secondary min-h-12'}>{labels[i]}</button>}
    </div>)}
  </div>
    <ConfirmCover side={side?(side-50)/20:0} arm={watch?arm:undefined}/>
  </>
}
