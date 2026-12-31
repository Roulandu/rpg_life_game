import {useState} from 'react'
import {academyTrial,controlWindow,duelProfile,manualChoice,parseTouch,talentChoices,type KeyMoment,type FilmRead,type WorldState} from '../../../domain'
import {KeeperRead} from './KeeperRead'

function practice(w:WorldState,read:FilmRead) {
  const gift=w.office?.gift??talentChoices(w.seed)[0]
  const moment=academyTrial(read.minute,gift,true)
  moment.kind='duel'
  moment.id='km:defense:retry:chase:livefoot:craft:tempo:cinema:readback:bait'+read.side+':practice:'+read.minute
  moment.sequence=[]
  moment.duel=duelProfile(w.players[w.playerId],gift)
  return moment
}

const action='seq:1:block'

function Result({m,id,retry}:{m:KeyMoment;id:string;retry:()=>void}){
  const window=controlWindow(m,action)
  const aim=parseTouch(id)!
  const right=window.run===(aim.x<50?'左':'右')
  const move=manualChoice(m,{...m.options[0],id:action,labelZh:'封堵'},id,false)
  const timing=aim.timing<window.timing?'早了，等他把球趟出去。':'慢了，在他变向时出脚。'
  return <section aria-label="拆招结果">
    <p className="text-base font-bold text-accent">{right?'读对了方向':'被第一步骗了'} · {move?.successChance===1?'断下来了！':'对手突过去了'}</p>
    <p className="my-2 text-sm">{right && !move?.successChance?timing:'第二步才是真方向，他最后走了'+window.run+'路。'}</p>
    <button type="button" className="btn-secondary min-h-11 w-full" onClick={retry}>再防一次</button>
  </section>
}

export function FilmChallenge({world,read}:{world:WorldState;read:FilmRead}){
  const [shot,set]=useState<string>()
  const m=practice(world,read)
  if(shot===undefined)return <button type="button" className="btn-secondary mb-3 w-full min-h-11" onClick={()=>set('')}>试着防这一球</button>
  return <section aria-label="拆招演练" className="mb-3 rounded-xl bg-slate-950 p-3 text-white">
    <div className="flex items-center justify-between text-xs font-bold">
      <span>模拟上场 {read.minute}′ 的对位 · 不计成绩</span>
      <button className="min-h-11 text-teal" onClick={()=>set(undefined)}>收起</button>
    </div>
    {shot?<Result m={m} id={shot} retry={()=>set('')}/>:<KeeperRead moment={m} id={action} awake={false} submit={set}/>}
  </section>
}
