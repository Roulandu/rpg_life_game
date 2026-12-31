import {ReadStop} from './ReadStop'
import {timedDefense} from '../../../domain'
import {GloveSave} from './GloveSave'
import {Backpedal} from './Backpedal'
import { Touchline } from './Touchline'
import { Dribble } from './Dribble'
import { PressTrap, trapMode } from './PressTrap'
import { KeeperThrow } from './KeeperOutlet'
import { EscapeRead } from './EscapeRead'
import { PassRead } from './PassRead'
import { ShotRead } from './ShotRead'
import { PitchGrass } from './PitchGrass'
import { AerialRead } from './AerialRead'
import { KeeperRead } from './KeeperRead'
import { isDistribution } from './DuelReplay'
import { GoalLine, BackLine, backLine } from './ReadPlay'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Players, type Motion } from './DuelPlayers'
import { carriesBall, keeperOutlet, clearanceAction, lanePass, supportArrives, liveShot, controlWindow, actionFamily, touchTarget, type KeyMoment, type KeyMomentOption } from '../../../domain'

type Point = { x: number; y: number }
type Props = { moment: KeyMoment; option: KeyMomentOption; awake: boolean; submit: (id: string) => void }

function encounter(penalty?: boolean, solo?: boolean) {
  if (solo) return '单刀对决'
  if (penalty) return '点球对决'
}

export function Ground({ motion, outlet, keeper, press, defense, penalty, solo, support }: { outlet?: number; support?: boolean; solo?: boolean; penalty?: boolean; defense?: boolean; motion?: Motion; keeper?: boolean; press?: boolean }) {
  if (keeper && (outlet || isDistribution(motion?.id ?? ''))) return <GoalLine motion={motion} outletX={outlet} />
  if (defense) return <BackLine motion={motion} />
  if (keeper) return <GoalLine motion={motion} />
  const duel = encounter(penalty, solo)
  return <>
    <PitchGrass />
    <g fill="none" stroke="#dcfff8" strokeWidth="2" opacity=".8">
      <path d="M0 67H500M94 67L15 178H485L406 67M162 67L135 105H365L338 67M186 178Q250 219 314 178" />
      <path d="M180 67V27H320V67" strokeWidth="5" />
      <path d="M183 39H317M183 52H317M202 28V66M225 28V66M250 28V66M275 28V66M298 28V66" opacity=".45" />
    </g>
    <g aria-label={support ? '横传接应与回追防守' : duel}>
      <Players motion={motion} press={press} penalty={!!duel && !support} />
    </g>
    {!motion && <path d="M236 156H262L249 167Z" fill="#dbff50" />}
    {!motion && <circle cx="270" cy="269" r="8" fill="white" stroke="#183748" strokeWidth="2" />}
  </>
}


function inside(p: Point) {
  return p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100
}

function powerFor(elapsed: number, base: number) {
  return elapsed > 200 ? Math.min(100, Math.round(elapsed / 9)) : base
}

function point(e: PointerEvent<SVGSVGElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  return { x: Math.round((e.clientX - box.left) * 100 / box.width), y: Math.round((e.clientY - box.top) * 100 / box.height) }
}

const hints = { ice: '绕开门将，瞄准球门空侧', burst: '斜切，避开正面逼抢', shield: '提前封堵对手线路', vision: '把球送到队友前方' }

function cue(keeper: boolean, id: string, kind: string) {
  if (id.endsWith(':press')) return '压住带球人的出球线，抢在他传球前断下'
  if (kind === 'headerDuel') return '盯住来球，抢在对手身前起跳'
  if (kind === 'clearance') return '选择出球落点，把球送离危险区'
  if (!keeper) return hints[actionFamily(id)]
  return isDistribution(id) ? '抬头看接应，快发到空当' : '守住门线，滑向来球方向'
}

function needsRead(moment: KeyMoment, id: string) {
  if (moment.kind === 'clearance' || isDistribution(id)) return false
  return moment.duel?.field?.role === 'GK' || backLine(moment) || timedDefense(moment,id)
}

function highBall(m:KeyMoment) {
  return m.kind==='headerDuel' && !m.sequence?.length
}

export function DuelPitch(props: Props) {
  const { moment, option, awake, submit } = props
  if (option.id.endsWith(':jockey')) return <Backpedal {...props} id={option.id}/>
  if (highBall(moment)) {
    return <AerialRead key={option.id} moment={moment} id={option.id} awake={awake} submit={submit} />
  }
  if (carriesBall(moment,option.id)) return <Dribble key={option.id} {...props} id={option.id}/>
  if (clearanceAction(moment,option.id)==='sideline') return <Touchline moment={moment} id={option.id} awake={awake} submit={submit}/>
  const outlet=keeperOutlet(moment,option.id)
  if (outlet==='throw') return <KeeperThrow {...props} id={option.id}/>
  if (trapMode(moment,option.id)) return <ReadStop key={option.id} {...props} id={option.id}><PressTrap {...props} id={option.id}/></ReadStop>
  if (outlet==='punt' || clearanceAction(moment,option.id) === 'long') return <EscapeRead id={option.id} awake={awake} submit={submit}/>
  if (lanePass(moment, option.id)) return <PassRead key={option.id} moment={moment} id={option.id} awake={awake} submit={submit} />
  if (liveShot(moment, option.id)) return <ShotRead key={option.id} moment={moment} id={option.id} awake={awake} submit={submit} />
  return <DefensePlay {...props}/>
}

function DefensePlay(props:Props) {
  const {moment,option,submit,awake}=props
  if (moment.id.includes(':glove:'))return <GloveSave moment={moment} id={option.id} submit={submit}/>
  if (needsRead(moment, option.id)) {
    return <ReadStop key={option.id} {...props} id={option.id}>
      <KeeperRead punch={option.labelZh === '双拳击出'} moment={moment} id={option.id} awake={awake} submit={submit} />
    </ReadStop>
  }
  return <AimPitch {...props} />
}

function passGuide(keeper: boolean, id: string, x: number) {
  const pass = isDistribution(id)
  return { outlet: pass ? x * 5 : undefined, show: !keeper || pass }
}

function AimPitch({ moment, option, awake, submit }: Props) {
  const keeper = moment.duel?.field?.role === 'GK'
  const t = touchTarget(moment, option.id)
  const guide = passGuide(keeper,option.id,t.x)
  const [cursor, move] = useState({ x: 50, y: 86 })
  const w = controlWindow(moment, option.id)
  const [advanced, expand] = useState(false)
  const [settings, adjust] = useState([65, 50, 50])
  const [held, hold] = useState<number>()
  const pending = useRef<{ point: Point; elapsed: number } | null>(null)
  function release() {
    const input = pending.current
    pending.current = null
    if (input) strike(input.point, input.elapsed)
  }
  const surface = usePitchSurface()
  const color = awake ? '#ffdb59' : '#daff52'
  function strike(p: Point, elapsed = 0) {
    if (!inside(p)) return
    const inputs = elapsed > 180 && advanced ? charge(elapsed, settings[2]) : settings
    const values = advanced ? inputs : [powerFor(elapsed, w.power), w.timing, w.curve]
    const detail = moment.duel?.field ? ',' + values.join(',') : ''
    submit(option.id + '@' + p.x + ',' + p.y + detail + (awake ? '!' : ''))
  }
  const key = aimKeys(cursor, move, strike)
  return <div className="mt-2">
    <p className="mb-2 text-sm font-bold">{cue(keeper, option.id, moment.kind)}{t.boost && ' · 天赋生效'}</p>
    <svg ref={surface} viewBox="0 0 500 310" role="button" aria-label="瞄准目标，方向键移动，回车确认" tabIndex={0}
      className="block w-full touch-none cursor-crosshair rounded-xl focus-visible:ring-2 focus-visible:ring-teal"
      onKeyDown={key} onPointerDown={e => { pending.current = null; e.currentTarget.setPointerCapture(e.pointerId); hold(e.timeStamp); move(point(e)) }}
      onPointerMove={e => { if (e.buttons) move(point(e)) }} onPointerCancel={() => { pending.current = null; hold(undefined) }}
      onPointerUp={e => {
        if (held != null) pending.current = { point: point(e), elapsed: e.timeStamp - held }
        hold(undefined)
      }}
      onClick={release} onTouchEnd={release}>
      <Ground outlet={guide.outlet} support={supportArrives(moment, option.id)} solo={moment.kind === 'oneOnOne'} penalty={moment.kind === 'penalty'} defense={backLine(moment)} keeper={keeper} press={moment.pressureRead} />
      {guide.show && <Lanes target={t} id={option.id} bend={advanced ? settings[2] - 50 : 0} />}
      <g stroke={color} fill={color}>
        <circle cx={t.x * 5} cy={t.y * 3.1} r={t.radius * 5} fillOpacity=".22" strokeWidth="3" />
        <circle cx={t.x * 5} cy={t.y * 3.1} r="5" />
        <path d={'M270 269L' + cursor.x * 5 + ' ' + cursor.y * 3.1} strokeDasharray="6 5" strokeWidth="3" />
        <circle cx={cursor.x * 5} cy={cursor.y * 3.1} r="10" fill="none" stroke="white" strokeWidth="3" />
      </g>
    </svg>
    {moment.duel?.field && <div className="mt-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span>{w.covered ? '对手觉醒 · 提前出脚' : '防线松动'} · {w.run}路</span>
        <button className="btn-secondary min-h-11" aria-expanded={advanced} onClick={() => expand(!advanced)}>
          {advanced ? '辅助蓄力' : '进阶操控'}
        </button>
      </div>
      {advanced && <ControlPad settings={settings} adjust={adjust} held={held}
        targets={[w.power, w.timing, w.curve]} />}
    </div>}
    <p className="mt-1 text-xs leading-5 text-muted">拖动瞄准，按住蓄力，松手出脚。也可直接点亮圈，或用方向键和回车。</p>
  </div>
}

function charge(elapsed: number, curve: number) {
  const power = Math.min(100, Math.round(elapsed / 9))
  const timing = Math.round(50 - 50 * Math.cos(elapsed * Math.PI / 450))
  return [power, timing, curve]
}

function ControlPad({ settings, adjust, targets, held }: {
  settings: number[]; adjust: (values: number[]) => void; targets: number[]; held?: number
}) {
  const [live, display] = useState<number[]>()
  useEffect(() => {
    if (held == null) return
    const timer = window.setInterval(() => display(charge(performance.now() - held, settings[2])), 32)
    return () => window.clearInterval(timer)
  }, [held, settings])
  const values = held == null ? settings : live ?? settings
  return <div className="mt-2 rounded-xl bg-card-2 px-3 py-2 text-xs">
    长按球场蓄力，看准时机松手。也可调整滑杆后轻点落点。
    {['力度', '时机', '弧线'].map((name, i) =>
      <label className="flex min-h-11 items-center gap-2" key={name}>
        {name}<input type="range" aria-label={name} className="h-11 w-0 flex-1 accent-teal" min={0} max={100}
          value={values[i]} onChange={e => adjust(settings.map((v, j) => i === j ? +e.target.value : v))} />
        <span className="w-20 tabular-nums">{values[i]} / 目标 {targets[i]}</span>
      </label>)}
  </div>
}

function aimKeys(cursor: Point, move: (p: Point) => void, strike: (p: Point) => void) {
  return function key(e: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Enter' || e.key === ' ') return strike(cursor)
    const x = cursor.x + (e.key === 'ArrowLeft' ? -4 : e.key === 'ArrowRight' ? 4 : 0)
    const y = cursor.y + (e.key === 'ArrowUp' ? -4 : e.key === 'ArrowDown' ? 4 : 0)
    move({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) })
  }
}

// 原生触摸结束后屏蔽合成点击，避免回放切换时误触下方新出现的按钮。
function usePitchSurface() {
  const surface = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const node = surface.current!
    node.scrollIntoView?.({ block: 'nearest' })
    const suppressTap = (e: TouchEvent) => e.preventDefault()
    node.addEventListener('touchend', suppressTap, { passive: false })
    return () => node.removeEventListener('touchend', suppressTap)
  }, [])
  return surface
}

function Lanes({ target: t, id, bend }: { target: Point; id: string; bend: number }) {
  return <>
      {actionFamily(id) === 'vision' && <path
        d={(t.x < 50 ? 'M139 118L' : 'M410 211L') + t.x * 5 + ' ' + t.y * 3.1}
        stroke="#6ff3ff" strokeWidth="4" strokeDasharray="8 4" />}
      <path d={'M270 269Q' + (t.x * 5 + bend * 2) + ' 180 ' + t.x * 5 + ' ' + t.y * 3.1}
        stroke="#fff" opacity=".75" strokeWidth="2" fill="none" strokeDasharray="4 6" />
  </>
}
