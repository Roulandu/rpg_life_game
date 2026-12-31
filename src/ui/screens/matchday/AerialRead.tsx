import {usePracticeClock} from './PracticeClock'
import {CornerMark} from './CornerMark'
import {boxWindow,boxRun} from '../../../domain'
import {useState} from 'react'
import { PitchGesture } from './PitchGesture'
import { ContactRing, useReadClock } from './ContactRing'
import { aerialEnd, actionFamily, controlWindow, touchTarget, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { Athlete } from './DuelPlayers'
import { useWindup } from './KeeperRead'

import {BoxChallenge,flight,type Cross} from './BoxChallenge'

function finish(result:Cross['result'],end:Cross['end']) {
  if(!result) return
  return end==='attack' && !result.success?'wide':'contact'
}

export function jumpWindow(beat:number,timing:number,margin:number) {
  const start=timing-margin
  const end=timing+margin
  if(beat<start) return '早了 '+(start-beat)+' 格'
  if(beat>end) return '晚了 '+(beat-end)+' 格'
  return '现在起跳'
}

export function Timing({beat,timing,margin,verb='起跳'}:{beat:number;timing:number;margin:number;verb?:string}) {
  const live=Math.abs(beat-timing)<=margin
  return <div aria-label={verb+'区间'} className="mt-2 text-xs font-bold">
    <div className="flex justify-between">
      <span>{verb}区间 {timing-margin}–{timing+margin}　当前 {beat}</span>
      <span className={live?'text-accent':'text-muted'}>{live?'现在'+verb:jumpWindow(beat,timing,margin)}</span>
    </div>
    <div className="relative bg-slate-700 h-2 rounded mt-1">
      <span className="absolute h-full rounded bg-lime-400" style={{left:timing-margin+'%',width:margin*2+'%'}}/>
      <b className="absolute -top-1 h-4 w-1 bg-white ring-1 ring-slate-800" style={{left:beat+'%'}}/>
    </div>
  </div>
}

function missedBall(result:Cross['result'],delta?:number) {
  if(result || delta==null || delta<=0) return 0
  return Math.min(1,delta/32)
}

export function CrossFlight(c:Cross) {
  const {delta,margin,stage,result,end}=c
  const kit = useKit()
  const t = Math.min(1, stage)
  const jump = Math.sin(Math.PI * Math.max(0, Math.min(1, stage - 0.5)))
  const miss=missedBall(result,delta)
  const {x,y}=flight(c,miss)
  return <svg role="img" data-finish={finish(result,end)} aria-label="边路传中 · 空中争顶" viewBox="0 0 500 310" className="w-full rounded-xl">
    <BoxChallenge cross={c}/>
    {end && <g transform={c.side<0?'translate(309 0)':undefined}>
      <rect x="5" y="6" width="181" height="34" fill="#091a2d"/>
      <text x="15" y="30" fontSize="20" fontWeight="bold" fill="#deff4d">{end === 'attack' ? '↑ 对方球门 · 攻' : '↓ 本方球门 · 守'}</text>
    </g>}
    <ellipse cx="246" cy="257" rx="64" ry="9" fill="#082039" opacity=".4" />
    <Athlete pose={{ x: 285 - 15 * t, y: 239 - jump * (result?.success ? 36 : 54),
      shirt: 5,color:kit.opponent, angle: -14 * jump, stride: -jump, kick: 0, rival: true }} />
    <g transform={'translate(0 ' + (-jump * 91) + ')'}>
      <Athlete pose={{ x: 206 + 28 * t, y: 253, shirt: kit.number, color: kit.color,
        angle: jump * 12, stride: jump, kick: 0, rival: false }} />
    </g>
    {delta != null && <g transform={'translate('+x+' '+y+')'}><ContactRing delta={delta} margin={margin??0}/></g>}
    <circle aria-label="传中足球" cx={x} cy={y} r="12" fill="white" stroke="#0d2336" strokeWidth="3" />
    <circle cx={x - 2} cy={y + 1} r="5" fill="#0d2336" />
  </svg>
}

function freshCorner(m:KeyMoment){
  return m.id.startsWith('km:air:') && m.id.includes(':cinema:')
}

function freeJump(m:KeyMoment,reduce:boolean|undefined,assisted:boolean){
  return !m.id.includes(':wing:') || reduce || assisted
}

function useJumpClock(moment:KeyMoment) {
  const [waiting,wait]=useState(()=>freshCorner(moment))
  const [paused,stop]=useState(false)
  const [assisted,guide]=useState(false)
  const {phase,reduce,focus}=useWindup(26,paused || waiting)
  const free=useReadClock(phase,reduce)
  const watch=paused && moment.id.includes(':livefoot:')
  const controls=watch?<button className="btn-secondary min-h-11" onClick={()=>stop(false)}>恢复实时 · 看准再起跳</button>:<div className="mt-1 flex items-center justify-between gap-2 text-xs">
    <button className="btn-secondary min-h-11" onClick={()=>stop(!paused)}>{paused?'恢复实时':'定格读球'}</button>
    {paused?<button className="btn-ghost min-h-11" onClick={()=>{free.toggle();stop(false);guide(true)}}>辅助回看</button>:'看准落点，定格后从原地继续'}
  </div>
  const clock=usePracticeClock(watch,phase,controls)
  if(waiting && !reduce)return {time:0,watch:true,guided:false,focus:undefined,controls:<button className="btn-primary w-full min-h-12 mt-2" onClick={()=>wait(false)}>准备好了 · 开角球</button>}
  if(freeJump(moment,reduce,assisted))return {...free,guided:true,focus:free.stopped?undefined:focus}
  return {...clock,focus:paused?undefined:focus,guided:paused && !moment.id.includes(':cinema:')}
}

export function AerialRead({ moment, id, awake, submit }: {
  moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void
}) {
  const [mark,choose]=useState(0)
  const run=boxRun(moment)
  if(run && !mark)return <CornerMark run={run} side={moment.minute%2?1:-1} commit={choose}/>
  return <Jump moment={moment} id={id} awake={awake} submit={submit} mark={mark}/>
}

function Jump({moment,id,awake,submit,mark}:{
  moment:KeyMoment;id:string;awake:boolean;submit:(id:string)=>void;mark:number
}) {
  const {time:t,controls,guided,watch,focus} = useJumpClock(moment)
  const w=controlWindow(moment,id)
  const {curve}=w
  const power=mark || w.power
  const {timing,margin,note}=boxWindow(moment,power,w.timing,w.radius)
  const target = touchTarget(moment, id)
  function jump(right: boolean) {
    if(watch)return
    const edge = actionFamily(id) === 'ice' ? 39 : 31
    submit(id + '@' + [right ? 100 - edge : edge, target.y, power, t, curve].join(',') + (awake ? '!' : ''))
  }
  return <section className="mt-2">
    <p className="mb-2 text-sm font-bold">{note?note+'，看落点。':'球到额前时起跳。'}{guided && moment.id.includes(':lanes:') ? '空当在' + (target.x < 50 ? '左' : '右') + '侧。' : aerialEnd(moment)==='attack'?'看门将移动，顶向另一侧。':'避开抢点人，顶向无人一侧。'}</p>
    <PitchGesture clock={focus?{focus,delta:t-timing,margin,verb:'起跳'}:undefined} commit={jump}>
      <CrossFlight mark={mark} open={target.x<50?-1:1} relay={id.endsWith(':square')} delta={t-timing} margin={margin} end={aerialEnd(moment)} stage={Math.min(1.32, t / timing)} side={moment.minute % 2 ? 1 : -1} />
    </PitchGesture>
    <Timing beat={t} timing={timing} margin={margin}/>
    {controls}
    <div className="mt-2 grid grid-cols-2 gap-1">
      <button disabled={watch} className="btn-secondary min-h-12 text-sm" onClick={() => jump(false)}>起跳 · 顶向左侧</button>
      <button disabled={watch} className="btn-secondary min-h-12 text-sm" onClick={() => jump(true)}>起跳 · 顶向右侧</button>
    </div>
  </section>
}
