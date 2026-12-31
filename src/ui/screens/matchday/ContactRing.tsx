import { useState } from 'react'

export function ContactRing({ delta, margin }: { delta:number; margin:number }) {
  const ready = Math.abs(delta) <= margin
  const r = 27 + Math.max(-5, Math.min(48, -delta * .88))
  return <g aria-label="触球时机环" data-ready={ready} fill="none">
    <circle r="28" stroke="#041d30" strokeWidth="9" opacity=".68"/>
    <circle r="28" stroke={ready?'#daff31':'#fff'} strokeWidth={ready?6:2.5} strokeDasharray={ready?'':'5 4'}/>
    <circle r={r} stroke={ready?'#faff72':'#daff31'} strokeWidth="3"/>
    {ready && <path d="M-47 0H-34M34 0H47M0 -47V-34" strokeWidth="7" stroke="#efff6f"/>}
  </g>
}

export function useReadClock(phase:number, reduce:boolean|undefined, challenge=false) {
  const [manual,set] = useState<number>()
  const [assisted,assist]=useState(false)
  const real=challenge && !assisted && !reduce
  const time = manual ?? (reduce ? 50 : phase)
  function toggle() { assist(true);set(manual == null ? time : undefined) }
  const controls = <div className="flex items-center gap-2 my-1">
    {!reduce && <button className="btn-secondary min-h-11 shrink-0 text-xs" onClick={toggle}>
      {manual == null ? '定格读球' : '恢复实时'}
    </button>}
    {manual != null || reduce
      ? <input aria-label="调整触球时机" type="range" className="w-full min-w-0 accent-teal" value={time} onChange={e=>set(+e.target.value)}/>
      : <span className="text-xs text-muted">{real?'实战读球 · 成功评分 +0.1，定格转辅助':'看球上的圈，合拢发亮时行动'}</span>}
  </div>
  return { time, controls, real, toggle }
}
