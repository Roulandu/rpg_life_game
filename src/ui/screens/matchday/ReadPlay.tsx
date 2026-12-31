import { PitchGrass } from './PitchGrass'
import { Play } from './KeeperScenarios'
import { CrossFlight } from './AerialRead'
import { useGameStore } from '../../../store'
import { saveScene, aerialEnd, actionFamily, touchTarget, type KeyMoment, type KeyMomentOption } from '../../../domain'
import { isDistribution } from './DuelReplay'
import { Ground } from './DuelPitch'
import { Athlete, type Motion } from './DuelPlayers'
import '../comic.css'

function registeredNumber(w: import('../../../domain').WorldState) {
  return w.office?.shirts?.byId[w.playerId] ?? 10
}

function oppositeColor(w: import('../../../domain').WorldState, side: string) {
  const r = w.lastMatch
  const away = r && w.clubs[side === 'home' ? r.awayId : r.homeId]
  const opponent = away?.colors.primary === w.clubs[w.clubId].colors.primary ? away?.colors.secondary : away?.colors.primary
  return opponent ?? '#f54539'
}

export function useKit() {
  const w = useGameStore(s => s.world)
  if (!w) return { number: 10, color: '#36e0df', opponent: '#f54539', mate: undefined }
  const r = w.lastMatch
  const side = r?.homeId === w.clubId ? 'home' : 'away'
  const lineup = r?.lineups?.[side]
  const number = lineup?.find(p => p.isUser)?.number ?? registeredNumber(w)
  const club = w.clubs[w.clubId]
  const mate = lineup?.find(p => p.id === w.office?.pitch?.partner)
  return { number, color: club.colors.primary, opponent: oppositeColor(w,side), mate: mate?.number }
}

function dive(motion?: Motion) {
  const outlet = isDistribution(motion?.id ?? '')
  const t = outlet ? 0 : motion?.t ?? 0
  const reach = motion?.success ? 1 : 0.54
  const x = 250 + ((motion?.x ?? 250) - 250) * t * reach
  const dir = x < 250 ? -1 : 1
  return { t, x, dir, outlet }
}

function Outlet({ x }: {x:number}) {
  const kit = useKit()
  const left = x < 250
  return <g aria-label="反击接应与盯防">
    <Athlete pose={{ x, y:126, angle:left ? -7 : 7, stride:.78, kick:0, shirt:kit.mate ?? 6, color:kit.color, rival:false }}/>
    <Athlete pose={{ x:x+(left ? 66 : -66), y:148, angle:left ? -18 : 18, stride:-.85, kick:0, shirt:5, color:kit.opponent, rival:true }}/>
    <Athlete pose={{ x:500-x, y:173, angle:-9, stride:.64, kick:0, shirt:8, color:kit.color, rival:false }}/>
  </g>
}

export function GoalLine({ motion, windup, outletX }: { motion?: Motion; windup?: number; outletX?: number }) {
  const kit = useKit()
  const { t, x, dir, outlet } = dive(motion)
  return <g aria-label="门线视角">
    <PitchGrass near />
    <path d="M0 47H500M0 128H500M0 272H500M86 272L157 105H343L414 272Z" stroke="#dcffef" strokeWidth="3" fill="none" />
    <path d="M0 83H500M0 202H500" stroke="#79ffb2" strokeWidth="42" opacity=".12" />
    <path d="M12 306V14H488V306" fill="none" stroke="#f3ffff" strokeWidth="9" />
    <path d="M23 39H477" stroke="#e6ecff" strokeDasharray="4 7" strokeWidth="8" />
    {outlet || outletX ? <Outlet x={outletX ?? motion!.x}/> :
      <Striker windup={windup} t={t} />}
    <Athlete pose={{ keeper:true, x, y: 268 - t * 49, angle: dir * t * 62, stride: t, kick: 0,
      shirt: kit.number, color: kit.color, rival: false }} />
    {!motion && <circle cx={outletX ? 270 : 266} cy={outletX ? 269 : 117} r="8" fill="white" />}
  </g>
}

function Striker({ windup, t }: { windup?: number; t: number }) {
  const lean = windup ?? 0
  const kick = windup === undefined ? 1 - t : Math.abs(lean)
  return <g transform={'translate(' + (248 + lean * 12) + ' 121) scale(1.45) translate(-248 -121)'}>
    <Athlete pose={{ x: 248, y: 121, angle: lean * 28, stride: lean * 1.2, kick, shirt: 9, rival: true }} />
  </g>
}

function isKeeper(moment: KeyMoment) {
  return moment.duel?.field?.role === 'GK'
}

function preferredPass(moment: KeyMoment, options?: KeyMomentOption[], route?: KeyMomentOption) {
  if (backLine(moment) || moment.kind === 'oneOnOne') return
  return route && moment.plan === 'link' ? route : options?.find(o => actionFamily(o.id) === 'vision')
}

function crossSide(moment: KeyMoment) {
  return moment.minute % 2 ? 1 : -1
}

function usePartner() {
  return useGameStore(s => s.world?.players[s.world.office?.pitch?.partner ?? '']?.nameZh)
}

function passSide(target?: { x: number }) {
  return target && target.x > 50 ? { left: '82%', top: '60%' } : { left: '28%', top: '34%' }
}

function FieldPreview({ moment, children }: { moment: KeyMoment; children: import('react').ReactNode }) {
  const scene = saveScene(moment)
  if (scene === 'close') return children
  const side = touchTarget(moment,'kick:1:block').x < 50 ? -1 : 1
  return <Play cross={scene === 'cross'} side={side} advance={.58} lean={0} />
}

export function ReadPlay({ moment, options, aim }: {
  moment: KeyMoment; options?: KeyMomentOption[]; aim?: (id: string) => void
}) {
  const route = options?.find(o => o.id === 'seq:1:' + moment.plan)
  const mate = usePartner()
  if (moment.kind === 'headerDuel') return <CrossFlight end={aerialEnd(moment)} stage={0.3} side={crossSide(moment)} />
  const pass = preferredPass(moment, options, route)
  const keeper = isKeeper(moment)
  const target = pass && touchTarget(moment, pass.id)
  return <div className="ink-pitch">
    {route && <button type="button" onClick={() => aim?.(route.id)}
      className="block min-h-11 w-full bg-lime-300 px-2 text-sm font-black text-slate-950">
      {route.labelZh}　{moment.plan === 'link' && mate} ↗</button>}
    <div className="relative">
    <FieldPreview moment={moment}><svg role="img" aria-label={keeper ? '门线视角 · 观察跑位' : '观察跑位与防守空当'} viewBox="0 0 500 310">
      <Ground solo={moment.kind === 'oneOnOne'} penalty={moment.kind === 'penalty'} defense={backLine(moment)} keeper={keeper} press={moment.pressureRead} />
      {target && !keeper && <path d={'M270 265 Q235 192 ' + target.x * 5 + ' ' + target.y * 3.1}
        stroke="#c4ff51" strokeWidth="4" strokeDasharray="7 6" fill="none" />}
    </svg></FieldPreview>
    {pass && aim && !keeper && <button type="button" onClick={() => aim(pass.id)}
      style={passSide(target)}
      className="absolute size-12 -translate-1/2 rounded-full border-2 border-lime-200 bg-lime-300/10"
      aria-label="点选接应队友" />}</div>
  </div>
}

export function backLine(m: KeyMoment) {
  return m.duel?.field?.role === 'DEF' && ['duel', 'clearance', 'headerDuel'].includes(m.kind)
}

export function BackLine({ motion, windup }: { motion?: Motion; windup?: number }) {
  const kit = useKit()
  const t = motion?.t ?? 0
  const dx = ((motion?.x ?? 250) - 250) * t
  const x = 250 + dx * (motion?.success ? 1 : 0.56)
  const y = 252 + ((motion?.y ?? 180) - 252) * t
  return <g aria-label="保护本方禁区">
    <PitchGrass near />
    <path d="M0 293H500M28 293L119 128H381L472 293M119 293L145 228H355L381 293M184 128Q250 67 316 128"
      fill="none" stroke="#ebfff4" strokeWidth="3" />
    <path d="M162 310V295H338V310" fill="none" stroke="white" strokeWidth="7" />
    <Striker windup={windup} t={t} />
    <Athlete pose={{ x: 378 - 52 * t, y: 93 + 65 * t, stride: 0.6, kick: 0, angle: -9, shirt: 7, rival: true }} />
    <Athlete pose={{ x: 107 + 56 * t, y: 204 - 27 * t, stride: 0.8, kick: 0, angle: 4,
      shirt: kit.mate ?? 6, color: kit.color, rival: false }} />
    <Athlete pose={{ x, y, stride: Math.sin(t * 7), kick: t, angle: dx * 0.22, shirt: kit.number, color: kit.color, rival: false }} />
    {!motion && <circle cx="266" cy="117" r="8" fill="white" stroke="#051729" strokeWidth="2" />}
  </g>
}
