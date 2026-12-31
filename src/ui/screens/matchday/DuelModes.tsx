import {MatchPace} from './TouchPace'
import { createContext, useEffect, useRef, useContext, useState, type ReactNode } from 'react'
import { useGameStore } from '../../../store'

const Deep = createContext(false)
export const useDeepMatch = () => useContext(Deep)

export function DuelModes({ children, skip, acting }: { children: ReactNode; skip: () => void; acting: boolean }) {
  const [deep, choose] = useState(false)
  const phase = useGameStore(s => s.livePlayback.phase)
  const jump = useGameStore(s => s.jumpToNextKeyMoment)
  const speed = useGameStore(s => s.setLiveSpeed)
  const resume = useGameStore(s => s.resumeLivePlayback)
  const mode = useGameStore(s => s.world?.office?.pitch?.mode)
  const start = useRef(false)
  useEffect(() => {
    if (mode !== 'auto' || start.current || acting || phase !== 'playing') return
    start.current = true
    skip()
  }, [mode, phase, acting, skip])
  const running = phase === 'playing' || phase === 'paused'
  return <Deep.Provider value={deep}>
    {running && <section aria-label="比赛节奏" className="mb-3 rounded-xl border border-line bg-card p-2">
      <div className="grid grid-cols-3 gap-2">
        <button disabled={acting} className="btn-ghost min-h-11" onClick={skip}>快速模拟</button>
        <button disabled={acting} className="btn-secondary min-h-11" aria-pressed={!deep}
          onClick={() => { choose(false); speed(4); void jump() }}>精彩时刻</button>
        <button disabled={acting} className="btn-secondary min-h-11" aria-pressed={deep}
          onClick={() => { choose(true); speed(1); resume() }}>深度比赛</button>
      </div>
      <p className="mt-1 text-xs text-muted">{deep ? '逐分钟观看 · 关键攻防默认手操' : '快速模拟将自动踢完，精彩时刻直达下一次选择。'}</p>
      <ControlSwitch />
    </section>}
    <MatchPace>{children}</MatchPace>
  </Deep.Provider>
}

export function ControlSwitch() {
  const mode = useGameStore(s => s.world?.office?.pitch?.mode)
  const act = useGameStore(s => s.actOnCareer)
  if (!mode) return null
  return <div className="flex items-center gap-1 text-xs">
    <strong>关键球</strong>
    {(['manual', 'assist', 'auto'] as const).map((id, i) => <button key={id}
      className="min-h-11 flex-1 rounded-lg font-bold aria-pressed:bg-teal/15 aria-pressed:text-accent"
      aria-pressed={mode === id} onClick={() => void act({ type: 'controlMode', mode: id })}>
      {['手操', '辅助', '自动'][i]}</button>)}
  </div>
}
