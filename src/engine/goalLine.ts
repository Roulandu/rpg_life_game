import { displayName, duelProfile, talentChoices, userEntryMinuteOf } from '../domain'
import type { KeyMoment, MatchReport, MatchSide, WorldState } from '../domain'
import { createRng } from '../lib'
import { optionsFor } from './data/keyMomentOptions'
import { goalState, momentState } from './liveSpell'
import { addBeatStats, appendSubAppearance, enterHalfTime } from './matchReport'

type Threat = { goalSide?: MatchSide; carrierId?: string }
const prefix = 'km:defense:close:line:'
const cover = 'km:defense:track:line:'

function guarding(world: WorldState, report: MatchReport, minute: number) {
  if (!report.userPlayed || !['GK','CB'].includes(world.players[world.playerId]?.position)) return false
  if (minute < userEntryMinuteOf(report)) return false
  return !report.events.some(e => e.isUser && e.type === 'injury' && e.minute <= minute)
}

function showdown(world: WorldState, r: MatchReport, minute: number, threat: Threat): KeyMoment {
  const player = world.players[world.playerId]
  const gift = world.office?.gift ?? talentChoices(world.seed)[0]
  const shooter = threat.carrierId ? world.players[threat.carrierId] : undefined
  const opponent = shooter ? displayName(shooter) : '对手'
  const isHome = r.homeId === world.clubId
  const score = r.homeGoals + '–' + r.awayGoals
  if(player.position==='CB') return emergency(wrapThreat(world,r,minute),opponent,score)
  const options = optionsFor('save', { player, isHome, opponents: { shooter: shooter ?? null, marker: null, keeper: null } })
    .filter(o => ['reflex','position'].includes(o.id))
  const titleZh = minute >= 80 ? '终场倒计时 · 门线生死球' : '最后一道防线'
  return {
    id: prefix + 'craft:tempo:glove:' + minute, kind: 'save', minute, titleZh, triggerZh: opponent + '起脚射正',
    promptZh: score + '，' + opponent + '起脚！这球一旦漏过，比分就会改写。',
    duel: duelProfile(player, gift, shooter), options,
    defaultOptionId: [...options].sort((a,b) => b.successChance - a.successChance)[0].id,
    roll: createRng(world.seed, 'goal-line', r.fixtureId, minute).next(),
  }
}

function wrapThreat(w:WorldState,r:MatchReport,minute:number){
  const player=w.players[w.playerId]
  const gift=w.office?.gift??talentChoices(w.seed)[0]
  const options=optionsFor('duel',{player,isHome:r.homeId===w.clubId}).filter(o=>['shoulder','commit'].includes(o.id))
  return {id:cover+'craft:tempo:'+minute,minute,options,duel:duelProfile(player,gift),
    roll:createRng(w.seed,'last-cover',r.fixtureId,minute).next()}
}

function emergency(state:ReturnType<typeof wrapThreat>,opponent:string,score:string):KeyMoment {
  return {...state,kind:'duel',defaultOptionId:'shoulder',titleZh:'最后一人 · 回追补位',
    triggerZh:opponent+'穿过中卫身后',promptZh:score+'，'+opponent+'已经突入禁区。你是最后一人，封死内切还是抢先出脚？'}
}

export function interceptShot(w: WorldState, r: MatchReport, minute: number, threat: Threat, own: MatchSide) {
  const side = threat.goalSide
  if (!side || side === own || !guarding(w, r, minute)) return
  const moment = showdown(w, r, minute, threat)
  r.keyMoments ??= []
  r.keyMoments.push(moment)
  r.keyMoments.sort((a,b) => a.minute - b.minute)
  r.currentMinute = minute
  r.liveState = { ...momentState(side), carrierId: threat.carrierId }
  appendSubAppearance(r, w.players[w.playerId], minute)
  return r.liveState
}

export function settleShot(w: WorldState, r: MatchReport, m: KeyMoment, concede: (side: MatchSide) => void) {
  const defender=m.id.startsWith(cover)
  if (!(defender || m.id.startsWith(prefix)) || !m.outcome) return
  const side = r.homeId === w.clubId ? 'away' : 'home'
  if (m.outcome.success) {
    addBeatStats(r, { home: {}, away: {}, [side]: { shots: 1, shotsOnTarget: defender?0:1 } })
    r.liveState = momentState(side === 'home' ? 'away' : 'home')
  } else {
    concede(side)
    r.liveState = goalState(side)
  }
  const saved=defender?' 回追封堵，守住了 ':' 把射门挡出，守住了 '
  m.outcome.textZh = displayName(w.players[w.playerId]) + (m.outcome.success?saved:' 没能挡住射门，比分变为 ') + r.homeGoals + '–' + r.awayGoals + '。'
  if (m.minute === 45) enterHalfTime(r)
}
