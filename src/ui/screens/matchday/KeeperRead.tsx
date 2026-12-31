import {defendClock,readBeat} from './ReadWindow'
import { Timing } from './AerialRead'
import { PitchGesture } from './PitchGesture'
import { useReadClock } from './ContactRing'
import { useEffect, useRef, useState } from 'react'
import { KeeperScenarios } from './KeeperScenarios'
import { showSide,saveScene, controlWindow, touchTarget, type KeyMoment } from '../../../domain'
import { KickCloseup } from './KickCloseup'
import { backLine } from './ReadPlay'

export function useWindup(tempo = 18,stopped=false,windowSpec?:{timing:number;margin:number}) {
  const {timing=0,margin=0}=windowSpec??{}
  const [phase, set] = useState(0)
  const offset=useRef(0)
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (stopped || reduce || !window.requestAnimationFrame) return
    let frame = 0
    let start: number | undefined
    function tick(ms: number) {
      start ??= ms-offset.current
      offset.current=(ms-start)%(tempo*(133+(margin?margin*2+6:0)))
      const raw=offset.current/tempo
      set(margin?readBeat(raw,timing,margin):Math.min(100,Math.round(raw)))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduce,tempo,stopped,timing,margin])
  return { phase, reduce }
}

type Props = { punch?: boolean; moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void }

function phaseText(hit: boolean, defense: boolean, early: boolean) {
  if (hit) return defense ? '变向！' : '起脚！'
  return early ? '助跑中' : '看下一次摆腿'
}

export function KeeperRead({ moment, id, awake, submit, punch }: Props) {
  const { phase, reduce } = useWindup(26,false,defendClock(moment,id))
  const {time:t, controls,real,blind} = useReadClock(phase,reduce,moment.id.includes(':craft:'),moment.id.includes(':readback:'),moment.id.includes(':cinema:'))
  const { timing, radius } = controlWindow(moment, id)
  const direction = touchTarget(moment, id).x < 50 ? -1 : 1
  const hit = Math.abs(t - timing) <= radius + 3
  function dive(x: number) {
    submit(id + '@' + x + ',57,65,' + t + (real?',51':',50') + (awake ? '!' : ''))
  }
  if (saveScene(moment) !== 'close' && !moment.sequence?.length) {
    return <KeeperScenarios punch={punch} moment={moment} id={id} awake={awake} submit={submit} phase={phase} reduce={reduce} />
  }
  const hide=real||blind
  const defense = backLine(moment)
  const turn = Math.min(1, t / timing)
  return <section className="my-2" aria-label="门线预判">
    <p className="mb-2 text-sm font-bold">{defense ? '看带球人重心，变向时横划封堵。' : '看支撑脚和肩膀，横划选边，摆腿时松手。'}</p>
    <PitchGesture commit={right=>dive(right?70:30)}>
      <KickCloseup delta={hide?undefined:t-timing} blind={hide} margin={radius+3} defense={defense} turn={turn} direction={showSide(moment,turn,direction)} hit={hit} />
    </PitchGesture>
    <Timing beat={t} timing={timing} margin={radius+3} verb={defense?'出脚':'扑救'}/>
    {controls}
    {!hide && <p className={'my-2 text-center text-sm font-bold ' + (hit ? 'text-accent' : 'text-muted')}>{phaseText(hit, defense, t < timing)}</p>}
    <DiveButtons dive={dive} defense={defense}/>
  </section>
}

function DiveButtons({dive,defense}:{dive:(x:number)=>void;defense:boolean}) {
  return <div className="grid grid-cols-2 gap-2">
      <button className="btn-secondary min-h-12" onClick={() => dive(30)}>{defense ? '封住左路' : '扑向左侧'}</button>
      <button className="btn-secondary min-h-12" onClick={() => dive(70)}>{defense ? '封住右路' : '扑向右侧'}</button>
    </div>
}
