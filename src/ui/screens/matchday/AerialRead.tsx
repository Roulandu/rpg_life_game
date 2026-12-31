import { useState } from 'react'
import { aerialEnd, actionFamily, controlWindow, touchTarget, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { Athlete } from './DuelPlayers'
import { useWindup } from './KeeperRead'

type Cross = { end?: 'attack' | 'defend'; stage: number; side: number; result?: { x: number; y: number; success: boolean } }

export function CrossFlight({ stage, side, result, end }: Cross) {
  const kit = useKit()
  const t = Math.min(1, stage)
  const after = Math.max(0, stage - 1)
  const jump = Math.sin(Math.PI * Math.max(0, Math.min(1, stage - 0.5)))
  const x = 246 + side * 229 * (1 - t) + after * ((result?.x ?? 246) - 246)
  const y = 90 - Math.sin(Math.PI * t) * 75 + after * ((result?.y ?? 90) - 90) - after * (1 - after) * 96
  return <svg role="img" aria-label="边路传中 · 空中争顶" viewBox="0 0 500 310" className="w-full rounded-xl">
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
    <circle cx={x} cy={y} r="12" fill="white" stroke="#0d2336" strokeWidth="3" />
    <circle cx={x - 2} cy={y + 1} r="5" fill="#0d2336" />
  </svg>
}

export function AerialRead({ moment, id, awake, submit }: {
  moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void
}) {
  const { phase, reduce } = useWindup()
  const [slider, set] = useState(50)
  const { timing, power, curve } = controlWindow(moment, id)
  const target = touchTarget(moment, id)
  const t = reduce ? slider : phase
  function jump(right: boolean) {
    const edge = actionFamily(id) === 'ice' ? 39 : 31
    submit(id + '@' + [right ? 100 - edge : edge, target.y, power, t, curve].join(',') + (awake ? '!' : ''))
  }
  return <section className="mt-2">
    <p className="mb-2 text-sm font-bold">白线进绿区时起跳。{moment.id.includes(':lanes:') ? '空当在' + (target.x < 50 ? '左' : '右') + '侧。' : '选择顶球方向。'}</p>
    <CrossFlight end={aerialEnd(moment)} stage={Math.min(1.32, t / timing)} side={moment.minute % 2 ? 1 : -1} />
    <div className="relative mt-2 h-2 overflow-hidden rounded-lg bg-slate-700" aria-label="起跳窗口">
      <span className="absolute inset-y-0 bg-lime-400" style={{left: timing-target.radius-3+'%', width:(target.radius+3)*2+'%'}}/>
      <span className="absolute inset-y-0 w-1 bg-white" style={{left:t+'%'}}/>
    </div>
    {reduce && <input aria-label="起跳时机" type="range" value={slider} onChange={e => set(+e.target.value)} />}
    <div className="mt-2 grid grid-cols-2 gap-1">
      <button className="btn-secondary min-h-12 text-sm" onClick={() => jump(false)}>起跳 · 顶向左侧</button>
      <button className="btn-secondary min-h-12 text-sm" onClick={() => jump(true)}>起跳 · 顶向右侧</button>
    </div>
  </section>
}
