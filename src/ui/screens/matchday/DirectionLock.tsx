import {ConfirmCover,ManualMark} from './HoldLine'
import {useState} from 'react'

type Props={clock?:React.ReactNode;signal?:string;arm?:(n:number)=>void;watch?:boolean;take:(x:number)=>void;labels:string[];keeper?:boolean}

function action(watch:boolean|undefined,x:number,side:number|undefined,label:string){
  if(watch)return '预选'+(x===30?'左':'右')+'侧'
  if(!side)return label
  return side===x?'现在'+label.replace('扑向','扑'):'换边'
}

function manualCue(side:number,labels:string[]){
  return labels[side===30?0:1].replace('扑向','扑')
}

function style(selected:boolean,armed:boolean){
  return (selected && armed?'btn-primary':'btn-secondary')+' min-h-12 px-1 text-sm aria-pressed:ring-2 aria-pressed:ring-lime-300'
}

export function DirectionLock({clock,signal,watch,take,labels,keeper,arm}:Props){
  const [side,set]=useState<number>()
  function act(x:number){
    if(watch)return set(x)
    if(side && x!==side)return set(undefined)
    take(x)
  }
  const waiting=watch && !keeper
  return <>
    {waiting && <div className="mt-2 grid grid-cols-2 gap-2" aria-label="固定出手区">
      {[30,70].map(x=><button type="button" key={x} className={style(side===x,false)}
        aria-pressed={side===x} onClick={()=>act(x)}>{action(true,x,side,'')}</button>)}
    </div>}
    {waiting && clock}
    {waiting && <p className="my-1 text-center text-xs text-muted">下方出脚键恢复后启用</p>}
    <div className={waiting?'waiting-keys':'mt-2 grid grid-cols-2 gap-2'} aria-label={waiting?'恢复后手动出脚':'固定出手区'}>
      {[30,70].map((x,i)=><button type="button" key={x} className={style(side===x,!watch)}
        disabled={waiting} aria-pressed={side===x} onClick={()=>act(x)}>{action(watch && keeper,x,waiting?undefined:side,labels[i])}</button>)}
    </div>
    {!waiting && clock}
    {!watch && side && <ManualMark side={side-50} signal={signal} action={manualCue(side,labels)}/>}
    <ConfirmCover reserve={waiting} side={side?(side-50)/20:0} arm={watch?arm:undefined}/>
  </>
}
