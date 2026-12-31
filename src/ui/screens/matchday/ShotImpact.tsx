import {ClosingBlock,MissTag} from './ClosingBlock'
import {sequenceView,strikeStyle,coveredFinish,outsideFrame,overBar,parseTouch,type KeyMoment} from '../../../domain'
import {shotMotion} from './PowerShot'

function contactType(success:boolean,high:boolean,wide:boolean,blocked:boolean) {
  if(success)return '球网受力'
  if(high)return '飞越横梁'
  if(wide)return '偏出球门'
  return blocked?'回追封堵':'手套触球'
}

function closedWindow(m:KeyMoment,id:string){
  const s=strikeStyle(m,id)
  const a=parseTouch(id)!
  if(!s || a.power<s.min || a.power>s.max)return
  if(a.timing<s.start)return 'early'
  if(a.timing>s.end)return 'late'
}

function contactHeight(high:boolean,blocked:boolean,y:number) {
  return high?-18:blocked?146:38+(y-8)*7
}

type Landing={tx:number;ty:number;late?:boolean;loose?:boolean}

function ballAt(m:KeyMoment,id:string,{tx,ty,late,loose}:Landing,t:number){
  const flight=Math.min(1,t/.82)
  const {lift,bend}=shotMotion(m,id,flight)
  const x=250+(tx-250)*flight+(tx<250?bend:-bend)
  const y=236+(ty-236)*flight-lift
  const rebound=late||loose?Math.max(0,(t-.82)/.18):0
  return {x:x+Math.sign(250-tx)*54*rebound,y:y+(loose?213-ty:68)*rebound,flight}
}

export function shotTrail(m:KeyMoment,id:string,end:Landing,t:number){
  const steps=Math.ceil(Math.min(end.late||end.loose?1:.82,t)*100)
  return Array.from({length:steps+1},(_,i)=>{
    const {x,y}=ballAt(m,id,end,Math.min(i/100,t))
    return x.toFixed(1)+','+y.toFixed(1)
  }).join(' ')
}

function collision(m:KeyMoment,id:string,success:boolean){
  const a=parseTouch(id)!
  const wide=!success && outsideFrame(a)
  const high=!success && (a.y<8 || overBar(m,id,a))
  const closed=!success && !wide && closedWindow(m,id)
  const blocked=!!closed || (!success && !wide && coveredFinish(m,id,a))
  return {a,wide,high,closed,blocked}
}

function stillLive(m:KeyMoment,id:string) {
  const index=m.sequence?.indexOf(id)??-1
  if(index<0)return false
  const sequence=m.sequence!.slice(0,index+1)
  return sequenceView({...m,sequence})?.stage==='loose'
}

function surface(m:KeyMoment,id:string,success:boolean) {
  const {a,high,wide,closed,blocked}=collision(m,id,success)
  const loose=!success && !wide && !high && stillLive(m,id)
  const save=!success && !wide && !high && (!blocked || loose && closed==='early')
  return {a,high,wide,closed,blocked,loose,save}
}

export function impact(m:KeyMoment,id:string,success:boolean,t:number) {
  const {a,high,wide,closed,blocked,loose,save}=surface(m,id,success)
  const late=closed==='late'
  const early=closed==='early'
  const tx=early&&!loose?(a.x<50?16:484):40+(a.x-36)*15
  const ty=late?181:contactHeight(high,blocked&&!save,a.y)
  const {x,y,flight}=ballAt(m,id,{tx,ty,late,loose},t)
  const label=closed?'错过出脚窗口':contactType(success,high,wide,blocked)
  return {x,y,tx,ty,late,early,loose,label,catchAt:save?{x:tx,y:ty}:undefined,flight,success}
}

export function ShotImpact({result,t}:{result:ReturnType<typeof impact>;t:number}) {
  const {tx,ty,success,catchAt,label}=result
  const block=result.late && <ClosingBlock t={t} tx={tx} ty={ty}/>
  if (t<.79)return block
  const stretch=Math.sin(Math.min(1,(t-.79)/.21)*Math.PI)*18+7
  return <g aria-label={label}>
    {block}
    {label==='错过出脚窗口' && <MissTag early={result.early} loose={result.loose}/>}
    {success && <g fill="none" stroke="#eafcff" strokeWidth="2" opacity=".94">
      {[-2,-1,0,1,2].map(i=><g key={i}>
        <path d={'M'+(tx+i*17)+' 38Q'+(tx+i*22+(tx<250?-stretch:stretch))+' '+ty+' '+(tx+i*17)+' 155'}/>
        <path d={'M40 '+(ty+i*10)+'Q'+tx+' '+(ty+i*10-stretch)+' 460 '+(ty+i*10)}/>
      </g>)}
    </g>}
    {(success || catchAt) && <g transform={'translate('+tx+' '+ty+')'} fill="none" stroke={success?'#e8ff60':'#fff'} strokeWidth="4">
      <path d="M-40 -21L-12 -8M-12 -19L-24 -48M32 -34L11 -13M47 7L15 4M-42 17L-13 7"/>
    </g>}
  </g>
}
