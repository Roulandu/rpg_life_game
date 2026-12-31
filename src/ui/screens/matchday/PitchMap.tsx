import {leftField} from './BenchView'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { MatchReport, PitchPlayer, PitchPoint, WorldState } from '../../../domain'
import { buildPitchFrame, displayName, userEntryMinuteOf } from '../../../domain'
import type { LivePlayback, LiveSpeed } from '../../../store'
import { PitchSvg } from './PitchSvg'
import { PitchAthlete } from './PitchAthlete'
import { flightOf, stagePlayers } from './pitchBroadcast'
import { usePitchAssets } from './pitchAssets'
import './pitchBroadcast.css'

const SPEED_MOVE_MS: Record<LiveSpeed, number> = { 1: 420, 2: 200, 4: 90 }

function PassLine({ path, trails }: { path: PitchPoint[]; trails: PitchPoint[] }) {
  if (path.length < 2) return null
  return (
    <svg data-testid="pitch-pass-line" viewBox="0 0 100 100" preserveAspectRatio="none"
      aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      {trails.map((p, i) => (
        <ellipse key={i} data-testid="pitch-trail" cx={p.x * 100} cy={p.y * 100} rx=".45" ry=".66"
          opacity={(i + 1) / 7} fill="white" />
      ))}
      <polyline points={path.map(p => `${p.x * 100},${p.y * 100}`).join(' ')}
        fill="none" stroke="white" strokeWidth=".95" strokeDasharray="3 4"
        strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".66" />
    </svg>
  )
}

interface BallProps {
  flight: ReturnType<typeof flightOf>
  speed: LiveSpeed
  moving: boolean
  minute: number
}

function Ball({ flight, speed, moving, minute }: BallProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const { end, height, path } = flight
  const startX = path[0]?.x
  const startY = path[0]?.y
  const { x, y } = end
  useEffect(() => {
    const node = ref.current
    if (!node?.animate || startX == null || startY == null || !moving || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const frames = [{ x: startX, y: startY }, { x, y }].map(p => ({ left: `${p.x * 100}%`, top: `${p.y * 100}%` }))
    const animation = node.animate(frames, { duration: SPEED_MOVE_MS[speed], easing: 'linear' })
    return () => animation.cancel()
  }, [startX, startY, x, y, moving, speed, minute])
  const style = { left: `${end.x * 100}%`, top: `${end.y * 100}%`, '--flight': `${height}cqw` } as CSSProperties
  return (
    <span ref={ref} data-testid="pitch-ball" className="broadcast-ball" style={style}>
      <svg data-testid="pitch-ball-icon" viewBox="0 0 32 32" aria-hidden="true" key={minute}>
        <circle cx="16" cy="16" r="15" fill="#f8faf7" stroke="#0b0f0c" strokeWidth="1.5" />
        <path fill="#0b0f0c" d="M16 7.2 21.4 11l-2.1 6.3h-6.6L10.6 11z" />
        <path fill="none" stroke="#0b0f0c" strokeWidth="1.4" strokeLinecap="round"
          d="M16 7.2 18 3.4M10.6 11 6.5 9.6M12.7 17.3 10.2 21.3M19.3 17.3l2.5 4M21.4 11l3.8-1.4" />
      </svg>
    </span>
  )
}

function pitchFrame(world: WorldState, match: MatchReport, playback: LivePlayback) {
  const goal = match.events.find(e => e.minute === match.currentMinute && e.type === 'goal')
  return buildPitchFrame({
    seed: world.seed,
    fixtureId: match.fixtureId,
    minute: match.currentMinute,
    lineups: match.lineups ?? { home: [], away: [] },
    possession: playback.possession,
    ballX: playback.ballX,
    carrierId: playback.carrierId,
    userEntryMinute: leftField(match) ? Infinity : userEntryMinuteOf(match),
    goalSide: goal?.side,
    history: playback.history,
  })
}

function MatchKey({ team, players, tactics, onSwitch, ready }: {
  team: string
  players: PitchPlayer[]
  tactics: boolean
  onSwitch: () => void
  ready: boolean
}) {
  const carrier = players.find(p => p.hasBall)
  const me = players.find(p => p.isUser)
  return (
    <div className="flex min-h-11 items-center gap-2 pl-3 pr-1 text-xs font-semibold text-white">
      <p data-testid="pitch-possession" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 py-1 [overflow-wrap:anywhere]">
        <span><span className="kit-swatch" />{team}控球</span>
        {carrier && <span className="font-normal"> {carrier.number} 号 {displayName(carrier)}</span>}
      </p>
      {me && <span className="shrink-0 text-lime-200">▼ 我 · {me.number} 号</span>}
      {ready ? (
        <button type="button" aria-label="战术视角" aria-pressed={tactics} onClick={onSwitch}
          className="min-h-11 min-w-11 rounded-lg px-2 text-xs text-white underline underline-offset-4">
          {tactics ? '转播' : '战术'}
        </button>
      ) : <span role="status" className="shrink-0 pr-2">战术视角</span>}
    </div>
  )
}

export function PitchMap({ world, match, playback }: { world: WorldState; match: MatchReport; playback: LivePlayback }) {
  const [tactics, setTactics] = useState(false)
  const assets = usePitchAssets()
  const frame = pitchFrame(world, match, playback)
  const entered = match.userPlayed && !leftField(match) && frame.minute >= userEntryMinuteOf(match)
  const players = stagePlayers([...frame.home, ...frame.away].filter(p => !p.isUser || entered))
  const team = frame.possession === 'home' ? match.homeName : match.awayName
  const flight = flightOf(frame)
  const moving = playback.phase === 'playing' && !tactics && assets === 'ready'
  const style = {
    '--pitch-move': `${SPEED_MOVE_MS[playback.speed]}ms`,
    '--pan': `${(0.5 - flight.end.x) * 3}%`,
  } as CSSProperties
  return (
    <section data-testid="pitch-map" data-possession={frame.possession} data-motion={moving ? 'live' : 'still'}
      data-assets={assets} data-view={tactics || assets !== 'ready' ? 'tactics' : 'broadcast'} data-goal-side={frame.goalSide} style={style}
      className="broadcast mb-3 overflow-hidden rounded-2xl">
      <MatchKey team={team} players={players} tactics={tactics} ready={assets === 'ready'} onSwitch={() => setTactics(v => !v)} />
      <div className="broadcast-ground">
        <div className="broadcast-camera">
          <div className="broadcast-stands" />
          <div className="broadcast-plane">
            <PitchSvg />
            <PassLine path={flight.path} trails={frame.trails} />
            {players.map(player => <PitchAthlete key={player.id} player={player} duration={moving ? SPEED_MOVE_MS[playback.speed] : 0} />)}
            <Ball flight={flight} moving={moving} minute={frame.minute} speed={playback.speed} />
          </div>
        </div>
        {frame.goalSide && <span data-testid="pitch-goal" className="broadcast-goal">GOAL · {frame.minute}′</span>}
      </div>
    </section>
  )
}
