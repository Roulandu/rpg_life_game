import { useEffect, useState } from 'react'
import { KeeperScenarios } from './KeeperScenarios'
import { saveScene, controlWindow, touchTarget, type KeyMoment } from '../../../domain'
import { KickCloseup } from './KickCloseup'
import { backLine } from './ReadPlay'

export function useWindup(tempo = 18) {
  const [phase, set] = useState(0)
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (reduce || !window.requestAnimationFrame) return
    let frame = 0
    let start: number | undefined
    function tick(ms: number) {
      start ??= ms
      set(Math.min(100, Math.round(((ms - start) % (tempo * 133)) / tempo)))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduce, tempo])
  return { phase, reduce }
}

type Props = { punch?: boolean; moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void }

function phaseText(hit: boolean, defense: boolean, early: boolean) {
  if (hit) return defense ? '变向！' : '起脚！'
  return early ? '助跑中' : '看下一次摆腿'
}

export function KeeperRead({ moment, id, awake, submit, punch }: Props) {
  const { phase, reduce } = useWindup()
  const [manual, setTiming] = useState(50)
  const { timing, radius } = controlWindow(moment, id)
  const direction = touchTarget(moment, id).x < 50 ? -1 : 1
  const t = reduce ? manual : phase
  const hit = Math.abs(t - timing) <= radius + 3
  function dive(x: number) {
    submit(id + '@' + x + ',57,65,' + t + ',50' + (awake ? '!' : ''))
  }
  if (saveScene(moment) !== 'close' && !moment.sequence?.length) {
    return <KeeperScenarios punch={punch} moment={moment} id={id} awake={awake} submit={submit} phase={phase} reduce={reduce} />
  }
  const defense = backLine(moment)
  const turn = Math.min(1, t / timing)
  return <section className="my-2" aria-label="门线预判">
    <p className="mb-2 text-sm font-bold">{defense ? '看带球人重心，在他变向时封住那一侧。' : '看支撑脚和肩膀，摆腿时向来球侧扑出。'}</p>
    <KickCloseup defense={defense} turn={turn} direction={direction} hit={hit} />
    <div className="relative my-2 h-3 overflow-hidden rounded bg-slate-600">
      <span className="absolute inset-y-0 bg-lime-400"
        style={{ left: (timing - radius - 3) + '%', width: (radius + 3) * 2 + '%' }} />
      <span className="absolute inset-y-0 w-1 bg-white" style={{ left: t + '%' }} />
    </div>
    {reduce && <input aria-label="出击时机" type="range" className="w-full" value={manual}
      onChange={e => setTiming(+e.target.value)} />}
    <p className={'my-2 text-center text-sm font-bold ' + (hit ? 'text-accent' : 'text-muted')}>{phaseText(hit, defense, t < timing)} · 绿区内出击</p>
    <div className="grid grid-cols-2 gap-2">
      <button className="btn-secondary min-h-12" onClick={() => dive(30)}>{defense ? '封住左路' : '扑向左侧'}</button>
      <button className="btn-secondary min-h-12" onClick={() => dive(70)}>{defense ? '封住右路' : '扑向右侧'}</button>
    </div>
  </section>
}
