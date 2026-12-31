import {markFinisher} from './rematchMark'
import {linkReply} from './linkReply'
import { defenseCredit,finalBall, followsPlan, parseTouch, sequenceView, matchImpact, protectsGoal, passAudition, positionGroup, plans, type CareerAction, type KeyMoment, type MatchMemory, type MatchReport, type WorldState } from '../domain'

type Command = Extract<CareerAction, { type: 'controlMode' | 'gamePlan' | 'nextPlay' | 'earnMinutes' }>

export function setGamePlan(w: WorldState, action: Command) {
  const p = w.office?.pitch
  if (!p || w.retired) return null
  if (action.type === 'earnMinutes') return earnMinutes(w, action)
  if (action.type === 'controlMode') return changeMode(w, action.mode)
  if (!p.trial || p.route || !Object.hasOwn(plans, action.route)) return null
  if (action.type === 'nextPlay') return nextPlay(w, action)
  return initialRoute(w, action.route)
}

function initialRoute(w: WorldState, route: import('../domain').Route) {
  const p = w.office!.pitch!
  if (w.lastMatch) return null
  if (route === 'link' && !p.partner) return null
  p.route = route
  return '首战战术 · ' + plans[p.route][0]
}

function earnMinutes(w: WorldState, action: Extract<Command, { type: 'earnMinutes' }>) {
  const latest = w.office!.pitch!.memories[0]
  if (latest?.match !== action.match || !passAudition(w, action.reads)) return null
  latest.rotation = true
  return '通过队内加试 · 下一场健康且体能达到 45，获得轮换机会'
}

function changeMode(w: WorldState, mode: 'manual' | 'assist' | 'auto') {
  if (!['manual', 'assist', 'auto'].includes(mode)) return null
  w.office!.pitch!.mode = mode
  return '已记住比赛操作方式'
}

function nextPlay(w: WorldState, action: Extract<Command, { type: 'nextPlay' }>) {
  const p = w.office!.pitch!
  const latest = p.memories[0]
  if (p.club !== w.clubId || !latest || latest.next || latest.match !== action.match) return null
  if (w.lastMatch?.status !== 'final' || w.lastMatch.fixtureId !== latest.match) return null
  if (action.route === 'link' && !w.clubs[w.clubId].squadIds.includes(p.partner ?? '')) return null
  latest.next = p.route = action.route
  return '下场约定 · ' + plans[p.route][0]
}

function present(w: WorldState, r: MatchReport) {
  const id = w.office?.pitch?.partner
  const side = r.homeId === w.clubId ? 'home' : 'away'
  return id && r.lineups?.[side].some(p => p.id === id) ? w.players[id] : undefined
}

export function preparePlan(w: WorldState, r: MatchReport) {
  const story = w.office?.pitch
  if (!story || w.international?.live?.tier) return
  const last = story.memories.find(m => m.club === w.clubId && m.minute)
  const role = positionGroup(w.players[w.playerId].position)
  const defending = role === 'GK' || role === 'DEF'
  const slot = planSlot(r,defending)
  if (slot) setRoute(w, r, slot, last)
  markFinisher(w,r,slot)
}

function planSlot(r: MatchReport,defending:boolean) {
  const slots = r.keyMoments?.filter(m => m.sequence && protectsGoal(m) === defending)
  if (!defending) return slots?.find(m=>!m.id.startsWith('km:air:'))
  return slots?.find(m=>m.kind==='duel' || m.kind==='save') ?? slots?.find(m=>!m.id.includes(':wing:'))
}

function setRoute(w: WorldState, r: MatchReport, slot: KeyMoment, last?: MatchMemory) {
  const story = w.office!.pitch!
  const route = story.club === w.clubId ? story.route : undefined
  if (route && (route !== 'link' || present(w, r))) slot.plan = route
  if (!last) return
  if (last.reaction === 'press') slot.pressureRead = true
  if (slot.plan) return
  if (last.reaction === 'return' && present(w, r)) slot.plan = 'link'
  if (last.reaction === 'retry') slot.plan = 'safe'
}

function highlight(r: MatchReport) {
  const moments = r.keyMoments ?? []
  return moments.find(m => m.plan && m.directed) ??
    moments.find(m => m.outcome?.goal || m.outcome?.assist) ??
    moments.find(m => m.directed && !m.outcome?.success) ?? moments.find(m => m.directed)
}

function reaction(w: WorldState, r: MatchReport, m?: KeyMoment): MatchMemory['reaction'] {
  if (w.players[w.playerId].injury) return 'recover'
  if (!r.userPlayed) return 'bench'
  if (!r.userStarted && (r.userRating ?? 0) >= 8 && r.userGoals + r.userAssists) return 'break'
  return playReaction(r, m)
}

function playReaction(r: MatchReport, m?: KeyMoment): MatchMemory['reaction'] {
  if (r.keyMoments?.some(k => k.outcome?.goal && k.kind !== 'penalty')) return 'press'
  if (r.userAssists || combined(m)) return 'return'
  return firstResult(m)===false ? 'retry' : 'regular'
}

function firstResult(m?:KeyMoment) {
  const final=m?.outcome?.success
  if (!m?.plan) return final
  const sequence=m.sequence ?? []
  if(sequence.length<2 || !parseTouch(sequence[0])?.advanced)return final
  return sequenceView({...m,sequence:sequence.slice(0,1)})?.last?.success ?? final
}

function combined(m?: KeyMoment) {
  return m?.sequence?.some(s => /:(combine|link)(@|$)/.test(s)) && firstResult(m)
}

const feedback = {
  recover: '先养伤。下一堂课留在录像室，我们把这场球再看一遍。',
  bench: '名单已经交了。明天来做三球加试，读对两次，下轮给你时间。',
  break: '从替补席改变比赛，这份表现会计入下次选人。首发还要靠你争。',
  press: '对方会盯紧你的射门。等第二个人扑过来，把球送到空当。',
  return: '你送球的时机我记住了。下次一起出场，我先斜插。',
  retry: '我们回训练场重来一次。先把球控制下来，再找下一步。',
  regular: '下一次拿球前先回头看，别让身后的脚步声骗了你。',
}

function promise(w: WorldState, m?: KeyMoment) {
  const story = w.office?.pitch
  if (!m?.plan || !m.directed || story?.route !== m.plan || story.club !== w.clubId) return
  return followsPlan(m,m.sequence?.[0] ?? '')
}

function judgement(memory: MatchMemory) {
  if (memory.kept === undefined) return ''
  if (!memory.kept) return memory.minute + '′ 你换了打法。'
  return memory.minute + '′ 你按约定做了。' + (memory.success ? '' : '没打成也算数。')
}

function waiting(w: WorldState, state: MatchMemory['reaction']) {
  if (state !== 'bench') return false
  const prev = w.office!.pitch!.memories.find(m => m.club === w.clubId && m.reaction !== 'bench')
  return prev?.next && prev.reaction === 'return'
}

function benchReply(w: WorldState) {
  const p = w.office?.pitch
  if (!p?.trial || p.club !== w.clubId) return '教练：“今天没上场。下轮名单，我会重新看你和同位置队友的状态。”'
  if (waiting(w, 'bench')) return '教练：“你上次的配合和新约定我都记着。下轮健康、体能达到 45，就给你轮换时间。”'
  return '教练：“' + feedback.bench + '”'
}

function response(w: WorldState, r: MatchReport, memory: MatchMemory) {
  const mate = present(w, r)
  const lead = judgement(memory)
  const state = memory.reaction
  if (state === 'bench') return benchReply(w)
  const coach = w.clubs[w.clubId].coach.nameZh
  if (memory.rotation && state !== 'recover') {
    const partner = state==='return' && mate ? mate.nameZh + '：“' + partnerReply(w) + '” ' : ''
    return partner + coach + '：“' + lead + rotationLine(w,r) + '”'
  }
  if (state === 'return' && !mate) return coach + '：“' + lead + '下一次留意队友的前插。”'
  const speaker = state === 'return' && mate ? mate.nameZh : w.clubs[w.clubId].coach.nameZh
  return speaker + '：“' + lead + (state === 'return' ? partnerReply(w) : feedback[state]) + '”'
}

function rotationLine(w:WorldState,r:MatchReport) {
  const stops=stopsFor(w,r)
  if(stops>=3)return stops+' 次救险，我看到了。下场健康、体能到 45，轮换里有你。'
  if (!w.office?.pitch?.memories[0]?.rotation) return '下场健康、体能到 45，就给你轮换时间。首发还要再争。'
  const line = r.userAssists ? '你让队友也有了机会。' : '连续从板凳上站出来，我看到了。'
  return line+'下一轮健康、体能达到 45，轮换里还有你。'
}

function partnerReply(w: WorldState) {
  if (positionGroup(w.players[w.playerId].position) === 'DEF') return '下次你上抢，我来补你身后的空当。'
  const keeper = w.players[w.playerId].position === 'GK'
  const echo = w.office!.pitch!.memories[0]?.reaction === 'return'
  const reply = keeper ? '我来护近角。拿稳了就找我，别急着开大脚。' : feedback.return
  const next = echo ? '对方已经认出这条线了。下次我先往回撤，等你抬头再跑。' : reply
  return next
}

export function recordPitchStory(w: WorldState, r: MatchReport) {
  const story = w.office?.pitch
  if (!story || r.status !== 'final' || w.international?.live?.tier) return
  if (story.memories.some(m => m.match === r.fixtureId && m.season === w.season)) return
  const m = highlight(r)
  const memory = makeMemory(w, r, m)
  memory.response = matchResponse(w,r,m,memory)
  if (memory.kept !== undefined && story.club === w.clubId) delete story.route
  story.memories.unshift(memory)
  story.memories.splice(120)
}

function matchResponse(w:WorldState,r:MatchReport,m:KeyMoment|undefined,memory:MatchMemory) {
  const impact = matchImpact(r)
  const opener = impact ? impact.minute+'′ '+impact.label+'，'+impact.score+'。' : ''
  const detail=(linkReply(w,r,m) ?? delivery(m)) + followThrough(m,memory)
  const stamp=detail && m && m.minute!==impact?.minute ? m.minute+'′ ' : ''
  return [opener, stamp+detail, response(w, r, memory)].filter(Boolean).join(detail?'\n':' ')
}

function delivery(m?:KeyMoment) {
  const o=m?.outcome
  if (!m || !o?.success || o.assist || !finalBall(m,o.optionId)) return ''
  return '你传到了，队友的射门被扑出。'
}

function followThrough(m:KeyMoment|undefined,memory:MatchMemory) {
  if(!memory.kept || memory.success!==false || !m?.outcome?.success) return ''
  if(m.sequence?.some(id=>/:press|:recover/.test(id))) return '第一下没打成，回防把球抢了回来。'
  return '第一下没打成，随后补救成功。'
}

function saved(m:KeyMoment){
  const first=defenseCredit(m)
  if(!first || first.won)return !!first
  if(!m.sequence?.[1]?.match(/^seq:2:(recover|press)(@|$)/))return false
  return !!sequenceView({...m,sequence:m.sequence.slice(0,2)})?.last?.success
}

function stopsFor(w:WorldState,r:MatchReport){
  const role=positionGroup(w.players[w.playerId].position)
  if(role!=='GK' && role!=='DEF')return 0
  return r.keyMoments?.filter(saved).length??0
}

function earnedRotation(w:WorldState,r: MatchReport) {
  if (!r.userPlayed || r.userStarted) return false
  if (r.userGoals > 0) return true
  const stops=stopsFor(w,r)
  return stops>=3 || ((r.userRating ?? 0) >= 8 && (r.userAssists > 0 || stops>0))
}

function makeMemory(w: WorldState, r: MatchReport, m?: KeyMoment): MatchMemory {
  return {
    match: r.fixtureId, season: w.season, club: w.clubId, minute: m?.minute ?? 0,
    line: m?.outcome?.textZh ?? (r.userPlayed ? '全场结束' : '未登场'),
    input: m?.outcome?.optionId, actor: present(w, r)?.id, response: '',
    rotation: earnedRotation(w,r),
    reaction: reaction(w, r, m), success: firstResult(m), kept: promise(w, m),
  }
}
