import {KeeperDeck} from './KeeperDeck'
import {chipCycle} from './ChipRead'
import {rebound,ReboundRead} from './SecondDive'
import {TrialNote} from './TrialContact'
import {usePace} from './TouchPace'
import {LiveInterval} from './LiveInterval'
import {DirectionLock} from './DirectionLock'
import {FilmCue} from './StandReaction'
import {useCover,CoverTrace,releaseHint} from './HoldLine'
import {defendClock,readBeat} from './ReadWindow'
import { Timing } from './AerialRead'
import { PitchGesture } from './PitchGesture'
import { useReadClock } from './ContactRing'
import { useEffect, useRef, useState } from 'react'
import { KeeperScenarios } from './KeeperScenarios'
import { showSide,saveScene, controlWindow, touchTarget, type KeyMoment } from '../../../domain'
import { KickCloseup } from './KickCloseup'
import { backLine } from './ReadPlay'

export function useWindup(tempo = 18,stopped=false,windowSpec?:{timing:number;margin:number},cycle=false) {
  const {timing=0,margin=0}=windowSpec??{}
  const [phase, set] = useState(0)
  const [loop,wrapped]=useState(false)
  const offset=useRef(0)
  const speed=usePace()
  const pace=useRef(speed)
  useEffect(()=>{pace.current=speed},[speed])
  const rate=useRef(1)
  function focus(slow:boolean){rate.current=slow ? .4 : 1}
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (stopped || reduce || !window.requestAnimationFrame) return
    let frame = 0
    let last: number | undefined
    function tick(ms: number) {
      const delta=ms-(last??ms)
      last=ms
      const elapsed=offset.current+delta*rate.current*pace.current
      const duration=tempo*(133+(margin?margin*2+6:0))
      if(elapsed>=duration)wrapped(true)
      offset.current=elapsed%duration
      const raw=offset.current/tempo
      set(cycle?chipCycle(raw):margin?readBeat(raw,timing,margin):Math.min(100,Math.round(raw)))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduce,tempo,stopped,timing,margin,cycle])
  return { phase, reduce, focus, loop }
}

export function ReadTiming({hidden,t,timing,margin,verb}:{hidden:boolean;t:number;timing:number;margin:number;verb:string}){
  const bar=<Timing beat={t} timing={timing} margin={margin} verb={verb}/>
  return hidden?<LiveInterval tip="看最后一步 · 定格可切换辅助">{bar}</LiveInterval>:bar
}

type Props = { punch?: boolean; moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void }

function phaseText(hit: boolean, defense: boolean, early: boolean) {
  if (hit) return defense ? '变向！' : '起脚！'
  return early ? '助跑中' : '看下一次摆腿'
}

export function disguised(m:KeyMoment,hide:boolean){
  return hide && !m.sequence?.length && m.id.includes(':disguise:')
}

function pressing(moment:KeyMoment){
  return backLine(moment) || moment.id.includes(':chase:')
}

function verb(defense:boolean){return defense?'出脚':'扑救'}

function liveDefense(m:KeyMoment){return m.id==='trial-1' || m.id.includes(':livefoot:')}

export function readBody(m:KeyMoment,hide:boolean){
  return disguised(m,hide) || (m.kind==='save' && hide && m.id.includes(':livefoot:'))
}

function drawRing(hide:boolean,defense:boolean,late:boolean){
  return !hide || defense && !late
}

function arrival(hide:boolean,delta:number,radius:number){
  return hide?Math.max(0,Math.min(1,.5+delta/(2*radius+6))):0
}

function actions(defense:boolean){
  return defense?['封住左路','封住右路']:['扑向左侧','扑向右侧']
}

function hint(defense:boolean,second:boolean){
  if(second)return '盯住反弹，选边后在圈合拢时扑球。'
  return defense?'看带球人重心，变向时横划封堵。':'看支撑脚和肩膀，横划选边，摆腿时松手。'
}

export function KeeperRead({ moment, id, awake, submit, punch }: Props) {
  const [stopped,stop]=useState(false)
  const { phase, reduce, focus } = useWindup(26,stopped,defendClock(moment,id))
  const {time:t, controls,real,watch,hide,toggle,stopped:fixed} = useReadClock(phase,reduce,moment.id.includes(':craft:'),moment.id.includes(':readback:'),{study:moment.id.includes(':cinema:'),stop,locked:liveDefense(moment)})
  const { timing, radius } = controlWindow(moment, id)
  const scene=saveScene(moment) !== 'close' && !moment.sequence?.length
  const cover=useCover({moment,id,awake,submit},{beat:t,timing,paused:fixed})
  const direction = touchTarget(moment, id).x < 50 ? -1 : 1
  const hit = Math.abs(t - timing) <= radius + 3
  function dive(x: number) {
    if(watch || cover.active)return
    submit(id + '@' + x + ',57,65,' + t + (real?',51':',50') + (awake ? '!' : ''))
  }
  if (scene) {
    return <KeeperScenarios focus={focus} stop={stop} punch={punch} moment={moment} id={id} awake={awake} submit={submit} phase={phase} reduce={reduce} />
  }
  const second=rebound(moment,id)
  const defense = pressing(moment)
  const late=disguised(moment,hide)
  const turn = Math.min(1, t / timing)
  const flight=arrival(hide,t-timing,radius)
  return <section className="my-2" aria-label="门线预判">
    <p className="mb-2 text-sm font-bold">{hint(defense,second)}</p>
    <TrialNote moment={moment}/>
    <FilmCue m={moment} turn={turn}/>
    <PitchGesture gloves={!defense} clock={fixed?undefined:{focus,late,delta:t-timing,margin:radius+3,verb:verb(defense)}} commit={right=>dive(right?70:30)}>
      {second?<ReboundRead m={moment} turn={turn} direction={direction} delta={t-timing} margin={radius+3}/>:
        <KickCloseup flight={flight} delta={drawRing(hide,defense,late)?t-timing:undefined} blind={hide} margin={radius+3} defense={defense} turn={turn} direction={showSide(moment,turn,direction)} hit={hit} />}
      <CoverTrace side={cover.shift}/>
    </PitchGesture>
    {!cover.active && <DirectionLock focus={focus} signal={releaseHint(late,t-timing,hit,verb(defense))} arm={side=>{cover.mark(side);toggle()}} watch={watch} take={dive} keeper={!defense}
      clock={<><div className="flow-root min-h-14"><ReadTiming hidden={readBody(moment,hide)} t={t} timing={timing} margin={radius+3} verb={verb(defense)}/></div>
        <KeeperDeck assist={cover.controls}>{controls}</KeeperDeck></>} labels={actions(defense)}/>}
    {cover.active && cover.controls}
    {!hide && <p className={'my-2 text-center text-sm font-bold ' + (hit ? 'text-accent' : 'text-muted')}>{phaseText(hit, defense, t < timing)}</p>}

  </section>
}
