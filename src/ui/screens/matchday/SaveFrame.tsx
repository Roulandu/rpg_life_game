import {useState} from 'react'
import {controlWindow,parseTouch,saveScene,showSide,type KeyMoment} from '../../../domain'
import {Play} from './KeeperScenarios'
import {KickCloseup} from './KickCloseup'
import {rebound,ReboundRead} from './SecondDive'

type Props={moment:KeyMoment;input:string}
function atMoment({moment:m,input}:Props,beat:number,lean:number){
  const key=input.split('@')[0]
  const {run,timing,radius}=controlWindow(m,key)
  const direction=run==='左'?-1:1
  const turn=beat/timing
  const side=showSide(m,turn,direction)
  const clock={delta:beat-timing,margin:radius+3}
  if(rebound(m,input))return <ReboundRead m={m} turn={Math.min(1,turn)} direction={direction} {...clock}/>
  if(!m.sequence?.[1] && saveScene(m)!=='close'){
    return <Play cross={saveScene(m)==='cross'} lean={lean} clock={clock} side={side} advance={turn}/>
  }
  const flight=Math.max(0,Math.min(1,.5+clock.delta/(clock.margin*2)))
  return <KickCloseup flight={flight} {...clock} direction={side} defense={false}
    blind turn={Math.min(1,turn)} hit={Math.abs(clock.delta)<=clock.margin}/>
}

function difference({moment:m,input}:Props){
  const a=parseTouch(input)
  if(!a?.advanced || m.duel?.field?.role!=='GK')return null
  const w=controlWindow(m,input.split('@')[0])
  const early=a.timing<w.timing
  const gap=Math.abs(a.timing-w.timing)-w.radius-3
  if(gap<=0 || (a.x<50)!==(w.run==='左'))return null
  return {a,early,gap}
}

export function SaveFrame(props:Props){
  const [frame,open]=useState<'mine'|'edge'>()
  const read=difference(props)
  if(!read)return null
  const {a,early,gap}=read
  const other=frame==='edge'
  const adjust=early?'再等':'提前'
  const beat=other?a.timing+(early?gap:-gap):a.timing
  if(!frame)return <button type="button" className="btn-secondary min-h-11 w-full mt-1 text-sm" onClick={()=>open('mine')}>
    {early?'早了':'晚了'} {gap} 格 · 看出手瞬间
  </button>
  return <section className="mt-1 bg-slate-950 p-1 text-white" aria-label="出手画面对照" data-beat={beat}>
    <div className="flex justify-between items-center text-xs">
      <b>{other?'模拟 · 刚好进入有效区间':'实际出手'} · 第 {beat} 格</b>
      <button className="min-h-11 px-2" onClick={()=>open(undefined)}>收起对照</button>
    </div>
    {atMoment(props,beat,a.x<50?-1:1)}
    <button className="btn-secondary w-full min-h-11 text-sm" onClick={()=>open(other?'mine':'edge')}>
      {other?'看我的出手':adjust+' '+gap+' 格'}
    </button>
  </section>
}
