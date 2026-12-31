import {useState} from 'react'
import { PitchGesture } from './PitchGesture'
import { ContactRing, useReadClock } from './ContactRing'
import { aerialEnd, actionFamily, controlWindow, touchTarget, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { Athlete } from './DuelPlayers'
import { useWindup } from './KeeperRead'

type Cross = { delta?:number; margin?:number; end?: 'attack' | 'defend'; stage: number; side: number; result?: { x: number; y: number; success: boolean } }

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

export function CrossFlight({ delta, margin, stage, side, result, end }: Cross) {
  const kit = useKit()
  const t = Math.min(1, stage)
  const after = Math.max(0, stage - 1)
  const jump = Math.sin(Math.PI * Math.max(0, Math.min(1, stage - 0.5)))
  const miss=missedBall(result,delta)
  const x = 246 - side*miss*116 + side * 229 * (1 - t) + after * ((result?.x ?? 246) - 246)
  const y = 90 + miss*112 - Math.sin(Math.PI * t) * 75 + after * ((result?.y ?? 90) - 90) - after * (1 - after) * 96
  return <svg role="img" data-finish={finish(result,end)} aria-label="边路传中 · 空中争顶" viewBox="0 0 500 310" className="w-full rounded-xl">
    <rect width="500" height="310" fill="#112f48" />
    <path d="M0 59H500M0 85H500M0 112H500" stroke="#9bd6d9" strokeWidth="12" strokeDasharray="5 9 14 6" />
    <path d="M0 128H500V310H0Z" fill="#157657" />
    <path d="M0 130H500M0 275H500M102 130L42 275M398 130L458 275" fill="none" stroke="#c7faed" strokeWidth="4" />
    {end && <g>
      <path d={end === 'attack' ? 'M128 130V49H372V130' : 'M70 310V275H430V310'} fill="none" stroke="#fff" strokeWidth="7"/>
      <rect x="5" y="6" width="181" height="34" fill="#091a2d"/>
      <text x="15" y="30" fontSize="20" fontWeight="bold" fill="#deff4d">{end === 'attack' ? '↑ 对方球门 · 攻' : '↓ 本方球门 · 守'}</text>
    </g>}
    <ellipse cx="246" cy="257" rx="64" ry="9" fill="#082039" opacity=".4" />
    <Athlete pose={{ x: 285 - 15 * t, y: 239 - jump * (result?.success ? 36 : 54),
      shirt: 5, angle: -14 * jump, stride: -jump, kick: 0, rival: true }} />
    <g transform={'translate(0 ' + (-jump * 91) + ')'}>
      <Athlete pose={{ x: 206 + 28 * t, y: 253, shirt: kit.number, color: kit.color,
        angle: jump * 12, stride: jump, kick: 0, rival: false }} />
    </g>
    {delta != null && <g transform={'translate('+x+' '+y+')'}><ContactRing delta={delta} margin={margin??0}/></g>}
    <circle cx={x} cy={y} r="12" fill="white" stroke="#0d2336" strokeWidth="3" />
    <circle cx={x - 2} cy={y + 1} r="5" fill="#0d2336" />
  </svg>
}

function useJumpClock(moment:KeyMoment) {
  const [paused,stop]=useState(false)
  const [assisted,guide]=useState(false)
  const {phase,reduce}=useWindup(26,paused)
  const free=useReadClock(phase,reduce)
  if(!moment.id.includes(':wing:') || reduce || assisted)return free
  const controls=<div className="mt-1 flex items-center justify-between gap-2 text-xs">
    <button className="btn-secondary min-h-11" onClick={()=>stop(!paused)}>{paused?'恢复实时':'定格读球'}</button>
    {paused?<button className="btn-ghost min-h-11" onClick={()=>{free.toggle();stop(false);guide(true)}}>辅助回看</button>:'看准落点，定格后从原地继续'}
  </div>
  return {time:phase,controls}
}

export function AerialRead({ moment, id, awake, submit }: {
  moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void
}) {
  const {time:t,controls} = useJumpClock(moment)
  const { timing, power, curve } = controlWindow(moment, id)
  const target = touchTarget(moment, id)
  function jump(right: boolean) {
    const edge = actionFamily(id) === 'ice' ? 39 : 31
    submit(id + '@' + [right ? 100 - edge : edge, target.y, power, t, curve].join(',') + (awake ? '!' : ''))
  }
  return <section className="mt-2">
    <p className="mb-2 text-sm font-bold">球到额前时起跳。{moment.id.includes(':lanes:') ? '空当在' + (target.x < 50 ? '左' : '右') + '侧。' : '选择顶球方向。'}</p>
    <PitchGesture commit={jump}>
      <CrossFlight delta={t-timing} margin={target.radius+3} end={aerialEnd(moment)} stage={Math.min(1.32, t / timing)} side={moment.minute % 2 ? 1 : -1} />
    </PitchGesture>
    <Timing beat={t} timing={timing} margin={target.radius+3}/>
    {controls}
    <div className="mt-2 grid grid-cols-2 gap-1">
      <button className="btn-secondary min-h-12 text-sm" onClick={() => jump(false)}>起跳 · 顶向左侧</button>
      <button className="btn-secondary min-h-12 text-sm" onClick={() => jump(true)}>起跳 · 顶向右侧</button>
    </div>
  </section>
}
