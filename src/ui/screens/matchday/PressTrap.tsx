import {usePracticeClock} from './PracticeClock'
import {DirectionLock} from './DirectionLock'
import {observeOnly} from './ContactRing'
import {useCover,CoverTrace} from './HoldLine'
import {defendClock} from './ReadWindow'
import { Timing } from './AerialRead'
import { PitchGesture } from './PitchGesture'
import { useState } from 'react'
import { showSide,controlWindow, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { useWindup } from './KeeperRead'
import { Athlete } from './PlayerFigure'
import { PitchGrass } from './PitchGrass'
import { useFlight } from './useFlight'
import { readAttempt } from './ReadTrace'

export function trapMode(m:KeyMoment,id:string) {
  if (!m.id.includes(':craft:') || m.kind!=='duel' || m.duel?.field?.role!=='DEF') return
  if (id.startsWith('seq:1:link')) return 'pair'
  if (isSlide(m,id)) return 'slide'
}

function isSlide(m:KeyMoment,id:string) {
  const slide=m.duel?.field?.style?.move?.includes('slide')
  return id.startsWith('seq:1:slide') || (slide && id.startsWith('seq:1:masterBlock'))
}

type Scene={pair:boolean;side:number;phase:number;move?:number;success?:boolean}
export function Chase({pair,side,phase,move=0,success}:Scene) {
  const kit=useKit()
  const lean=Math.min(1,Math.max(0,(phase-.3)*1.6))
  const feint=phase<.7?Math.sin(phase*Math.PI/.7):0
  const shift=Math.sin(phase*6)*18+side*(69*lean-52*feint)
  const x=250+shift
  const y=88+phase*83
  const t=Math.abs(move)
  const defender=250+move*73
  const wing=250-side*(151-75*lean-45*t)
  const ballX=x+side*18*lean+(success?-side*83:side*70)*t
  const ballY=y+12+(success?-38:96)*t
  return <svg viewBox="0 0 500 300" className="w-full rounded-xl" role="img" aria-label={pair?'双人包夹':'滑铲截球'}>
    <PitchGrass near/>
    <path d="M0 285H500M30 285L112 136H388L470 285M173 136Q250 78 327 136M145 300V281H355V300"
      stroke="#fff" strokeWidth="3" fill="none"/>
    {pair && <>
      <path d={'M'+wing+' 211L'+(250-side*85)+' 123'} strokeWidth="8" stroke="#9ad9ff" strokeDasharray="7 5"/>
      <Athlete pose={{x:wing,y:193+lean*19,angle:side*15,stride:Math.sin(phase*15),kick:t,
        shirt:kit.mate??6,rival:false,color:kit.color}}/>
      <text x={wing} y="110" textAnchor="middle" fill="white" stroke="#071626" strokeWidth="5"
        paintOrder="stroke" fontSize="20" fontWeight="900">搭档</text>
    </>}
    <Athlete pose={{x,y,shirt:9,rival:true,angle:shift*.24,stride:Math.sin(phase*19),kick:lean*.5,color:kit.opponent}}/>
    <ellipse cx={250+side*73} cy="183" rx="43" ry="19" fill="#dfff4433" stroke="#eaff80" strokeWidth="3" strokeDasharray="7 5"/>
    <Athlete pose={{x:defender,y:268-t*62,angle:move*(pair?21:73),stride:.7,kick:t*1.2,rival:false,shirt:kit.number,color:kit.color}}/>
    <circle cx={ballX} cy={ballY} r="11" fill="white" stroke="#061424" strokeWidth="3"/>
    <circle cx={ballX} cy={ballY} r="4" fill="#061424"/>
  </svg>
}

type Props={moment:KeyMoment;id:string;awake:boolean;submit:(id:string)=>void}

function adjustable(reduce:boolean|undefined,scrub:boolean,paused?:number){
  return reduce || (scrub && paused!=null)
}

function pauseText(moment:KeyMoment,reduce?:boolean){
  return !reduce && moment.id.includes(':livefoot:') && <span className="text-xs">定格选边，恢复后出脚</span>
}

function TrapPause({onResume}:{onResume:()=>void}){
  return <button className="btn-secondary min-h-11" onClick={onResume}>恢复跑动 · 看准再出脚</button>
}

function useTrapClock(moment:KeyMoment,id:string) {
  const [paused,set]=useState<number>()
  const {phase,reduce,focus}=useWindup(31,paused!=null,defendClock(moment,id))
  const [guided,assist]=useState(false)
  const [scrub,enable]=useState(!moment.id.includes(':readback:'))
  const beat=paused??(reduce?50:phase)
  const watch=observeOnly(moment.id.includes(':livefoot:'),paused,reduce)
  const controls=watch?<TrapPause onResume={()=>set(undefined)}/>:<div className="flex items-center gap-2">
      {!reduce && <button className="btn-ghost min-h-11 shrink-0" onClick={()=>{assist(!moment.id.includes(':livefoot:'));set(paused==null?beat:undefined)}}>{paused==null?'定格读球':'恢复跑动'}</button>}
      {pauseText(moment,reduce)}
      {paused!=null && !scrub && <button className="btn-ghost min-h-11" onClick={()=>enable(true)}>辅助调时</button>}
      {adjustable(reduce,scrub,paused) && <input type="range" aria-label="回看跑动" className="min-w-0 flex-1" value={beat} onChange={e=>set(+e.target.value)}/>}
    </div>
  const stopped=paused!=null || reduce
  const clock=usePracticeClock(watch,beat,controls,stopped)
  return {...clock,focus,beat:clock.time,stopped,live:!guided && !reduce && !clock.adjusting}
}

export function PressTrap({moment,id,awake,submit}:Props) {
  const {focus,watch,beat,controls,live,stopped}=useTrapClock(moment,id)
  const {timing,run,radius}=controlWindow(moment,id)
  const cover=useCover({moment,id,awake,submit},{beat,timing,paused:stopped})
  const pair=trapMode(moment,id)==='pair'
  function take(side:number) {
    if(watch)return
    submit(id+'@'+[side,57,65,beat,live?51:50].join(',')+(awake?'!':''))
  }
  return <section className="my-2">
    <p className="mb-2 text-sm font-bold">{pair?'搭档封住一边。等球进圈，从另一侧合围。':'等球离开对方脚下，进入虚线圈时伸脚铲球。'}</p>
    <PitchGesture clock={stopped?undefined:{focus,delta:beat-timing,margin:radius+3,verb:'出脚'}} commit={right=>take(right?70:30)}>
      <Chase phase={Math.min(1.6,beat/timing)} pair={pair} side={showSide(moment,beat/timing,run==='左'?-1:1)}/>
      <CoverTrace side={cover.shift}/>
    </PitchGesture>
    {!cover.active && <DirectionLock focus={focus} watch={watch} take={take} labels={pair?['向左合围','向右合围']:['铲向左侧','铲向右侧']}/>}
    <Timing beat={beat} timing={timing} margin={radius+3} verb="出脚"/>
    <div className="flex items-center justify-between">{!cover.active && controls}{cover.controls}</div>

  </section>
}

export function TrapReplay({moment,id}:{moment:KeyMoment;id:string}) {
  const t=useFlight()
  const a=readAttempt(moment,id)
  if (!a) return null
  const phase=Math.min(1.6,a.aim.timing/a.timing.timing)
  return <figure><Chase phase={phase*Math.min(1,t*2)} pair={trapMode(moment,id)==='pair'}
    side={a.timing.run==='左'?-1:1} move={(a.actual==='左'?-1:1)*Math.max(0,2*t-1)} success={a.success}/>
    <figcaption className="my-2 text-sm font-bold">对手走{a.timing.run}侧 · 你封{a.actual}侧 · {Math.abs(a.error)<=a.margin?'时机合适':a.error<0?'出脚早了':'出脚晚了'}</figcaption>
  </figure>
}
