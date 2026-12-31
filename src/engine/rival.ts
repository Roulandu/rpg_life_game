import {
  ATTR_KEYS, POSITION_WEIGHTS, clamp, computeLeagueTable, nationalRules, overall, round1, trackedPlayer,
} from '../domain'
import type { MatchReport, NationalCandidate, Player, Rival, WorldState } from '../domain'
import { createRng } from '../lib'
import { retiring } from './academy'
import { cupWinner } from './domesticCup'
import { leagueTopScorer } from './seasonAwards'

/** 国家队仍用独立临时槽。sourceId 关联真实球员且不触碰俱乐部合同。 */
export function nominateRival(w: WorldState, pool: NationalCandidate[], tier: keyof typeof nationalRules) {
  const r = w.office?.rival
  if (!r || r.retired || r.country !== w.players[w.playerId].nationality) return
  const p = trackedPlayer(w, r.id)
  const rule = nationalRules[tier]
  if (!p || p.injury || p.age < rule.min || p.age > rule.max) return
  const slot = pool.find(c => c.position === p.position)
  if (!slot) return
  Object.assign(slot, {
    sourceId: p.id, name: p.name, nameZh: p.nameZh, age: p.age, attributes: { ...p.attributes },
  })
}

function meeting(w: WorldState, report: MatchReport, r: Rival) {
  const lineups = report.lineups
  if (!lineups) return null
  const own = report.homeId === w.clubId ? 'home' : 'away'
  const other = own === 'home' ? 'away' : 'home'
  if (w.international?.live?.tier) {
    const alias = w.international.pool?.players.find(p => p.sourceId === r.id)
    if (!alias) return null
    return lineups[own].some(p => p.id === alias.id) ? 'national' : null
  }
  if (lineups[own].some(p => p.id === r.id)) return 'together'
  return lineups[other].some(p => p.id === r.id) ? 'against' : null
}

export function rivalChallenge(w: WorldState) {
  const r = w.office?.rival
  if (!r || r.challenge || r.retired) return null
  r.challenge = true
  return '向' + r.name + '发起同场挑战，下一次同场争取获胜且评分达到 7 分。'
}

function settleChallenge(w: WorldState, report: MatchReport, r: Rival, score: number) {
  if (!r.challenge) return ''
  delete r.challenge
  const passed = score > 0 && (report.userRating ?? 0) >= 7
  const p = w.players[w.playerId]
  p.confidence = clamp(p.confidence + (passed ? 3 : -1), 0, 100)
  return passed ? ' · 挑战成功，自信 +3' : ' · 挑战未达成，自信 −1'
}

const replies = {
  rematch: '约定复仇，下次直接取胜自信 +4，否则 −2',
  peace: '握手和解，士气 +2',
  decline: '拒绝约战，专注自己的训练',
}

export function replyToRival(w: WorldState, reply: keyof typeof replies) {
  const r = w.office?.rival
  if (r?.arc?.state !== 'lost' || r.retired || !r.losses || !Object.hasOwn(replies, reply)) return null
  r.arc.state = reply
  const p = w.players[w.playerId]
  if (reply === 'peace') p.morale = clamp(p.morale + 2, 0, 100)
  return r.name + ' · ' + replies[reply]
}

function settleReply(w: WorldState, r: Rival, score: number) {
  const arc = r.arc!
  if (arc.state !== 'rematch') {
    if (score < 0) arc.state = 'lost'
    else if (arc.state === 'lost') arc.state = 'open'
    return score < 0 ? ' · 赛后可在一生之敌回应这次失利' : ''
  }
  const p = w.players[w.playerId]
  arc.state = score > 0 ? 'avenged' : 'failed'
  p.confidence = clamp(p.confidence + (score > 0 ? 4 : -2), 0, 100)
  return score > 0 ? ' · 复仇成功，自信 +4' : ' · 未能复仇，自信 −2'
}

function verifiedMeeting(w: WorldState, report: MatchReport, r: Rival) {
  const f = w.fixtures[report.fixtureId]
  if (f?.status !== 'played' || f.report !== report || r.arc?.seen.includes(report.fixtureId)) return
  const kind = meeting(w, report, r)
  if (!kind) return
  r.arc ??= { seen: [], state: 'open' }
  r.arc.seen.push(report.fixtureId)
  return kind
}

function outcome(score: number) {
  return score > 0 ? 'wins' : score < 0 ? 'losses' : 'draws'
}

function spirit(score: number, kind: string) {
  return score > 0 ? 2 : kind === 'against' && score < 0 ? -1 : 0
}

export function recordRivalMatch(w: WorldState, report: MatchReport) {
  const r = w.office?.rival
  if (!r || r.retired || !report.userPlayed || report.status !== 'final' || r.lastMatch === report.fixtureId) return
  const kind = verifiedMeeting(w, report, r)
  if (!kind) return
  r.lastMatch = report.fixtureId
  const score = (report.homeGoals - report.awayGoals) * (w.clubId === report.homeId ? 1 : -1)
  const result = outcome(score)
  r[kind === 'against' ? result : kind]++
  const label = { national: '国家队并肩', together: '俱乐部并肩', against: '直接交锋' }[kind]
  const line = report.homeName + ' ' + report.homeGoals + '–' + report.awayGoals + ' ' + report.awayName
  const reply = kind === 'against' ? settleReply(w, r, score) : ''
  const challenge = settleChallenge(w, report, r, score) + reply
  r.meetings.unshift(report.season + ' 第' + report.week + '周 · ' + label + ' · ' + line + challenge)
  r.meetings = r.meetings.slice(0, 12)
  const user = w.players[w.playerId]
  const morale = spirit(score, kind)
  user.morale = clamp(user.morale + morale, 0, 100)
  w.news.unshift({ id: 'rival:' + report.fixtureId, kind: 'match', season: w.season, week: w.week,
    title: label + ' · ' + r.name, body: line + challenge + '。士气变化 ' + morale + '。' })
}

function award(w: WorldState, r: Rival, label: string) {
  const entry = w.season + ' · ' + r.club + ' · ' + label
  if (!r.honors.includes(entry)) r.honors.unshift(entry)
  r.honors = r.honors.slice(0, 120)
}

/** 升降级改变球队归属之前固定本季荣誉。 */
export function rivalHonors(w: WorldState) {
  const r = w.office?.rival
  if (!r || r.retired) return
  const p = w.players[r.id]
  if (!p) return
  const league = w.leagues[w.clubs[p.clubId].leagueId]
  if (!league) return
  const table = computeLeagueTable(w, league.id)
  if (table[0]?.clubId === p.clubId && table[0].played > 0) award(w, r, league.nameZh + '冠军')
  if (cupWinner(w) === p.clubId) award(w, r, '国内杯冠军')
  if (leagueTopScorer(w, league.id)?.id === p.id) award(w, r, '联赛金靴')
}

/** 达到潜力后可以用专项训练换取经验，不再提高加权总评。 */
function specialize(p: Player) {
  const weights = POSITION_WEIGHTS[p.position]
  const key = ATTR_KEYS.filter(k => k !== 'mental' && p.attributes[k] > 11)
    .sort((a, b) => (weights[b] ?? 0) - (weights[a] ?? 0))[0]
  if (!key || !weights[key] || !weights.mental) return
  const amount = Math.min(0.6, 96 - p.attributes.mental)
  p.attributes[key] = round1(p.attributes[key] - Math.ceil(10 * amount * weights.mental / weights[key]) / 10)
  p.attributes.mental = round1(p.attributes.mental + amount)
}

function improve(w: WorldState, p: Player) {
  const rng = createRng(w.seed, 'rival-development', p.id, w.season)
  const room = Math.max(0, p.potential - overall(p))
  if (!room && p.age < 30) return specialize(p)
  const step = p.age < 30 ? Math.min(room, rng.float(0.7, 2.6)) : -rng.float(0.2, 0.7)
  for (const key of ATTR_KEYS) {
    p.attributes[key] = round1(clamp(p.attributes[key] + step * rng.float(0.7, 1.1), 10, 96))
  }
}

function retire(w: WorldState, p: Player, r: Rival) {
  r.retired = w.season
  delete r.challenge
  const retired = w.retiredPlayers ??= {}
  retired[p.id] = { season: w.season, name: r.name, clubId: p.clubId, history: p.history, finalGoals: p.seasonStats.goals }
  w.news.unshift({ id: 'retire:' + r.id, kind: 'club', season: w.season, week: w.week,
    title: r.name + ' 宣布退役', body: '在' + r.club + '挂靴。你们的交锋与合作记录已保存在生涯页。' })
}

export function rivalSeason(w: WorldState) {
  const r = w.office?.rival
  if (!r || r.retired || r.lastSeason === w.season) return
  const p = trackedPlayer(w, r.id)
  if (!p) return
  r.lastSeason = w.season
  if (!w.players[p.id]) {
    const country = p.clubId.split(':')[1]
    if (w.international?.pyramid?.[country]?.champion === p.clubId) award(w, r, '顶级联赛冠军')
    p.age = w.season + 1 - p.birthYear
  }
  if (retiring(w, p)) retire(w, p, r)
  else improve(w, p)
}
