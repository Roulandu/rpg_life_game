import {useRef,useState,type ReactNode} from 'react'
import {controlWindow,saveScene,showSide,timedDefense,type KeyMoment} from '../../../domain'
import {useReadMode} from './TouchPace'
import {useFlight} from './useFlight'
import {Chase,trapMode} from './PressTrap'
import {KickCloseup} from './KickCloseup'
import {Play} from './KeeperScenarios'
import {rebound,ReboundRead} from './SecondDive'

type PlayProps={moment:KeyMoment;id:string;submit:(input:string)=>void;awake:boolean}
type View=PlayProps & {exit:()=>void;replay:()=>void}

function Moment({moment:m,id,turn}:{moment:KeyMoment;id:string;turn:number}){
  const w=controlWindow(m,id)
  const real=w.run==='左'?-1:1
  const side=showSide(m,turn,real)
  const trap=trapMode(m,id)
  if(trap)return <Chase phase={turn} pair={trap==='pair'} side={side}/>
  if(rebound(m,id))return <ReboundRead m={m} turn={turn} direction={real} delta={(turn-1)*w.timing} margin={w.radius+3}/>
  if(!m.sequence?.length && saveScene(m)!=='close'){
    return <Play lean={0} side={side} cross={saveScene(m)==='cross'} advance={turn}/>
  }
  const defender=m.duel?.field?.role!=='GK'
  return <KickCloseup turn={turn} direction={side} blind={!defender} hit={false} defense={defender} flight={Math.max(0,turn-.8)*3.2}/>
}

function Decision({moment,id,submit,awake,exit,replay}:View){
  const stage=useFlight(true)
  const sent=useRef(false)
  function take(x:number){
    if(sent.current || stage<1)return
    sent.current=true
    const beat=controlWindow(moment,id).timing
    submit(id+'@'+[x,57,65,beat,50].join(',')+(awake?'!':''))
  }
  return <section aria-label="触球定格" className="my-2">
    <p className="mb-2 text-sm font-bold" role="status">{stage===1?'停在触球瞬间 · 看清来球再选边':'看他的最后一步…'}</p>
    <Moment moment={moment} id={id} turn={stage}/>
    <div className="mt-2 grid grid-cols-2 gap-2">
      <button disabled={stage<1} className="btn-secondary min-h-12" onClick={()=>take(30)}>守左侧</button>
      <button disabled={stage<1} className="btn-secondary min-h-12" onClick={()=>take(70)}>守右侧</button>
    </div>
    <div className="flex justify-between text-xs">
      <button className="btn-ghost min-h-11" onClick={replay}>再看一遍</button>
      <button className="btn-ghost min-h-11" onClick={exit}>回到实时</button>
    </div>
    <p className="text-center text-xs text-muted">你选方向，辅助把握时机 · 无实时加分</p>
  </section>
}

export function ReadStop({children,...play}:PlayProps & {children:ReactNode}){
  const [enabled,set]=useReadMode()
  const [pass,replay]=useState(0)
  if(!timedDefense(play.moment,play.id))return children
  if(enabled)return <Decision {...play} key={pass} exit={()=>set(false)} replay={()=>replay(pass+1)}/>
  return <>
    <div className="flex items-center justify-between gap-1 text-xs">
      <span>也可以让球停在触球瞬间</span>
      <button className="btn-secondary min-h-11 shrink-0 px-3" onClick={()=>set(true)}>触球定格</button>
    </div>
    {children}
  </>
}
