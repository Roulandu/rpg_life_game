import {useGameStore} from '../../../store'
import {ShotFinish} from './ShotFinish'
import {restartRoute,RestartReplay} from './RestartReplay'
import {GloveReplay} from './GloveSave'
import {MarkReplay} from './Backpedal'
import { jumpWindow } from './AerialRead'
import { boxWindow,controlWindow,touchTarget } from '../../../domain'
import { SidelineReplay } from './Touchline'
import { DribbleReplay } from './Dribble'
import { TrapReplay, trapMode } from './PressTrap'
import { ThrowReplay } from './KeeperOutlet'
import { EscapeReplay } from './EscapeRead'
import { Breakdown } from './Breakdown'
import { useState } from 'react'
import { ClaimReplay, highClaim } from './ClaimReplay'
import { PassReplay } from './PassRead'
import { StrikeReplay } from './ShotRead'
import { carriesBall, keeperOutlet, clearanceAction, lanePass, aerialEnd, liveShot, strikeFamily, parseTouch, sequenceView, actionFamily, type KeyMoment } from '../../../domain'
import { useFlight } from './useFlight'
import { ReadTrace, readAttempt } from './ReadTrace'
import { CrossFlight } from './AerialRead'
import { backLine } from './ReadPlay'
import { Ground } from './DuelPitch'

// 输入坐标是草皮上的投影，飞行中单独计算离地高度和纵深缩放。
function trajectory(id: string, t: number) {
  const key = id.split('@')[0]
  const { x, y, curve = 50, power = 75 } = parseTouch(id)!
  const shot = actionFamily(key) === 'ice'
  const distance = 1 + (269 - y * 3.1) / 220
  const depth = 1 + (distance - 1) * t
  const travel = t * distance / depth
  const lift = (shot ? power * 2.5 : 44) * t * (1 - t) / depth
  const ground = 269 + (y * 3.1 - 269) * travel
  return { x: 270 + (x * 5 - 270) * travel + (curve - 50) * 4 * t * (1 - t), y: ground - lift, ground, r: 9 / depth }
}

function impact(special: boolean, success: boolean, keeper: boolean) {
  const label = success ? (keeper ? '封住来球' : '撕开防线') : '遭遇反制'
  return (special ? '绝技' : '觉醒') + ' · ' + label
}

export function isDistribution(id: string) {
  return /:(launch|reset)(@|$)/.test(id)
}

function includeRunners(solo: boolean | undefined, id: string) {
  return solo && actionFamily(id.split('@')[0]) === 'vision'
}

function incoming(keeper: boolean, id: string, defense?: boolean) {
  return (keeper || defense) && !isDistribution(id)
}

type KickProps={ scorer?:import('../../../domain').MatchLineupPlayer; solo?: boolean; penalty?: boolean; defense?: boolean; id: string; success: boolean; awake: boolean; keeper: boolean }

function Flight(props:KickProps) {
  const {scorer,id}=props
  const clock = useFlight(!!scorer)
  const time=scorer ? Math.min(clock*2,1) : clock
  const [hidden, hide] = useState(false)
  if (hidden) return null
  if(scorer && clock>=.5)return <ShotFinish scorer={scorer} id={id} goal wing time={clock*2-1}/>
  return <KickFrame {...props} time={time} hide={hide}/>
}

function KickFrame({id,success,awake,keeper,defense,penalty,solo,time,hide}:KickProps & {time:number;hide:(v:boolean)=>void}){
  const t = time * time * (3 - 2 * time)
  const special = /:arc@|:master/.test(id)
  const zoom = 1 + Math.sin(t * Math.PI) * (awake || special ? 0.35 : 0.12)
  const end = trajectory(id, 1)
  const ball = trajectory(id, t)
  if (incoming(keeper, id, defense)) {
    ball.x = 266 + (end.x - 266) * t
    ball.y = 117 + (end.y - 117) * t
    ball.ground = ball.y + 10
  }
  const color = awake ? '#ffcf47' : '#baffef'
  const trail = Array.from({ length: 12 }, (_, i) => trajectory(id, Math.max(0, t - i * 0.026)))
  return <div><svg className="my-2 w-full rounded-xl" role="img" aria-label={awake ? '觉醒触球回放' : '触球回放'} viewBox="0 0 500 310">
    <g transform={'translate(' + 250 * (1 - zoom) + ' ' + ball.y * (1 - zoom) + ') scale(' + zoom + ')'}>
    <Ground support={includeRunners(solo, id)} solo={solo} penalty={penalty} defense={defense} keeper={keeper} motion={{ id, success, t, x: end.x, y: end.y }} />
    {(awake || special) && <g stroke="#ffdd60" strokeWidth="4" opacity=".7">
      {Array.from({ length: 18 }, (_, i) =>
        <path key={i} d={'M' + i * 30 + ' 310l' + (ball.x - i * 30) * 0.32 + ' -42'} />)}
    </g>}
    <ellipse cx={ball.x} cy={ball.ground + ball.r} rx={ball.r * 1.2} ry="3" fill="#012c2a" opacity=".6" />
    {!incoming(keeper, id, defense) && trail.map((b, i) => <circle key={i} cx={b.x} cy={b.y} fill={color} opacity={(12 - i) / 17}
      r={b.r * (awake ? 2.6 : 1.3) * (12 - i) / 12} />)}
    <circle cx={ball.x} cy={ball.y} r={ball.r} fill="white" stroke="#122538" strokeWidth="2" />
    <circle cx={ball.x} cy={ball.y} r={ball.r * 0.45} fill="#122538" />
    </g>
    {(awake || special) && <g opacity={1 - t}>
      <path d="M0 17L386 6L343 62L0 72Z" fill="#101b30" />
      <text x="22" y="51" fontSize="28" fontWeight="900" fontStyle="italic" fill="#fff060">
        {impact(special, success, keeper)}
      </text>
    </g>}
  </svg>
  <button className="btn-ghost min-h-11" onClick={() => hide(true)}>跳过回放</button></div>
}

export function DuelReplay({ moment }: { moment: KeyMoment }) {
  return <Breakdown key={moment.id + ':' + moment.sequence?.length} moment={moment} renderStep={m => <StepReplay moment={m}/>} />
}

function StepReplay({ moment }: { moment: KeyMoment }) {
  const route=restartRoute(moment)
  if(route)return <RestartReplay moment={moment} route={route}/>
  const last = moment.sequence?.at(-1) ?? strikeInput(moment)
  if (parseTouch(last)?.advanced) {
    if (moment.id.includes(':glove:') && parseTouch(last)?.curve===62)return <GloveReplay moment={moment} id={last}/>
    if (last.includes(':jockey@')) return <MarkReplay moment={moment} id={last}/>
    const scene=animatedStep(moment,last)
    if (scene) return scene
  }
  if (highClaim(moment)) return <ClaimReplay moment={moment} />
  return <TouchReplay moment={moment} />
}

function animatedStep(moment:KeyMoment,last:string) {
  if (carriesBall(moment,last) && parseTouch(last)?.curve!==50) return <DribbleReplay moment={moment} id={last}/>
  const outlet=keeperOutlet(moment,last)
  if (outlet==='throw') return <><PriorStop moment={moment}/><ThrowReplay moment={moment} id={last}/></>
  if (outlet==='punt') return <><PriorStop moment={moment}/><EscapeReplay id={last}/></>
  if (trapMode(moment,last)) return <TrapReplay moment={moment} id={last}/>
  if (clearanceAction(moment,last)==='sideline') return <SidelineReplay moment={moment} id={last}/>
  if (clearanceAction(moment,last) === 'long') return <EscapeReplay id={last}/>
  if (lanePass(moment, last)) {
    return <><PriorStop moment={moment}/><PassReplay key={last} moment={moment} id={last} /></>
  }
}

function TouchReplay({ moment }: { moment: KeyMoment }) {
  const last = sequenceView(moment)?.last
  const id = moment.sequence?.at(-1) ?? strikeInput(moment)
  const success = last?.success ?? moment.outcome?.success
  if (success === undefined) return null
  const shot = shotInput(moment, id)
  if (shot) return <StrikeReplay moment={moment} id={shot} success={success} />
  if (isAerial(moment, id)) {
    return <HeaderReplay id={id} moment={moment} success={success} />
  }
  return ordinaryTouch(moment,id,success)
}

function ordinaryTouch(moment:KeyMoment,id:string,success:boolean){
  if (moment.outcome?.assist && id.startsWith('kick:1:combine@'))return <ThroughReplay moment={moment} id={id}/>
  if (defenseTrace(moment, id)) return <ReadTrace key={id} moment={moment} input={id} />
  return <>
    {isDistribution(id) && <PriorStop moment={moment} />}
    <RecordedTouch solo={moment.kind === 'oneOnOne'} penalty={moment.kind === 'penalty'} defense={backLine(moment)} id={id} success={success} keeper={keeperView(moment)} />
  </>
}

function ThroughReplay({moment,id}:{moment:KeyMoment;id:string}){
  const scorer=useGameStore(s=>{
    const r=s.world?.lastMatch
    const goal=r?.goals.find(g=>g.fromKeyMoment && g.minute===moment.minute && g.assistId===s.world?.playerId)
    return goal && r?.lineups?.[goal.side].find(p=>p.id===goal.scorerId)
  })
  return <Flight id={id} success awake={!!parseTouch(id)?.awake} keeper={false} scorer={scorer}/>
}

function defenseTrace(moment: KeyMoment, id: string) {
  return !isDistribution(id) && readAttempt(moment, id)
}

function PriorStop({ moment }: { moment: KeyMoment }) {
  const sequence = moment.sequence?.slice(0,-1)
  const input = sequence?.at(-1)
  if (!input || !sequence) return null
  const earlier = { ...moment, sequence, outcome: undefined }
  if (highClaim(earlier)) return <ClaimReplay moment={earlier}/>
  const a = readAttempt(earlier, input)
  if (!a) return null
  const verb = keeperView(moment) ? '扑向' : '封住'
  return <div className="flex justify-between rounded-lg bg-slate-900 p-2 text-xs text-white">
    <span>第 {sequence.length} 步 · 来球{a.timing.run}侧</span>
    <span>{verb}{a.actual}侧</span><span>{a.error < -a.margin ? '过早' : a.error > a.margin ? '过晚' : '时机正好'}</span>
  </div>
}

function keeperView(moment: KeyMoment) {
  return moment.duel?.field?.role === 'GK'
}

function shotInput(moment: KeyMoment, id: string) {
  if (parseTouch(id)?.advanced && liveShot(moment, id.split('@')[0])) return id
}

function isAerial(moment: KeyMoment, id: string) {
  return moment.kind === 'headerDuel' && (moment.sequence?.length ?? 0) <= 1 && parseTouch(id)
}

function HeaderReplay({ id, moment, success }: { id: string; moment: KeyMoment; success: boolean }) {
  const time = useFlight()
  const { x, y, timing,power } = parseTouch(id)!
  const w=controlWindow(moment,id.split('@')[0])
  const window=boxWindow(moment,power,w.timing,w.radius)
  const deviation=jumpWindow(timing,window.timing,window.margin)
  const end=aerialEnd(moment)
  const opt=id.split('@')[0]
  const open=touchTarget(moment,opt).x<50?-1:1
  const shot=opt.endsWith(':shoot') || opt.endsWith(':square')
  const tx=!success && end==='attack' ? (x<50?73:427) : x*5
  const reason=deviation==='现在起跳' ? '方向未避开盯防' : deviation
  return <figure>
    <CrossFlight mark={window.note?power:undefined} open={open} shot={shot} relay={opt.endsWith(':square')} end={end} stage={time*2} side={moment.minute%2?1:-1} result={{x:tx,y:headerY(moment,y),success}}/>
    <figcaption aria-label="争顶结果" className="py-1 text-sm font-bold">
      {window.note} {success?'抢到落点':reason} · 起跳 {timing} · 有效区间 {window.timing-window.margin}–{window.timing+window.margin}
    </figcaption>
  </figure>
}

function headerY(m: KeyMoment, y: number) {
  if (aerialEnd(m) === 'attack') return 78
  return aerialEnd(m) === 'defend' ? 28 : y * 3.1
}

function strikeInput(moment: KeyMoment) {
  const option = moment.options.find(o => o.id === moment.outcome?.optionId.split('@')[0])
  const input = moment.outcome?.optionId ?? ''
  const strike = option && input.includes('@') ? 'kick:1:' + strikeFamily(moment, option) + '@' + input.split('@')[1] : ''
  return strike
}

export function RecordedTouch({ id, success, keeper, defense, penalty, solo }: { solo?: boolean; penalty?: boolean; defense?: boolean; id: string; success: boolean; keeper: boolean }) {
  const input = parseTouch(id)
  if (!input) return null
  return <Flight solo={solo} penalty={penalty} defense={defense} key={id} id={id} success={success} awake={input.awake} keeper={keeper} />
}
