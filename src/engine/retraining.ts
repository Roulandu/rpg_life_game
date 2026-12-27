import { POSITION_LABELS, keeperCommitment, computeClubStrength, positionGoal, positionLocked } from '../domain'
import type { CareerAction, Fixture, MatchReport, Position, Retraining, TrainingFocus, WorldState } from '../domain'
import { dailyId } from './dayContext'

function change(w: WorldState, d: Retraining, to: Position) {
  const user = w.players[w.playerId]
  if (positionLocked(w) || user.position === to) return null
  const from = user.position
  const veteran = user.age >= 30 && !d.veteran && !!d.plan
  if (veteran) {
    d.veteran = to
    user.attributes.mental = Math.min(96, user.attributes.mental + 2)
  }
  d.known = [...new Set([...d.known, from, to])]
  d.changes.unshift({ season: w.season, week: w.week, from, to, veteran })
  d.changes.length = Math.min(120, d.changes.length)
  delete d.plan
  user.position = to
  const club = w.clubs[w.clubId]
  club.strength = computeClubStrength(club, w.players)
  return '主位置改为' + POSITION_LABELS[to] + (veteran ? ' · 职业第二春' : '')
}

function learn(w: WorldState, d: Retraining, to: Position) {
  const from = w.players[w.playerId].position
  if (d.plan || from === to || !Object.hasOwn(POSITION_LABELS, to) || d.known.includes(to)) return null
  d.plan = { from, to, points: 0, minutes: 0, requested: false, games: [] }
  return '开始学习' + POSITION_LABELS[to]
}

function request(w: WorldState, plan: NonNullable<Retraining['plan']>) {
  if (plan.requested || plan.minutes >= 30 || w.players[w.playerId].injury) return null
  if (plan.points < positionGoal(plan.from, plan.to)) return null
  plan.requested = true
  return '下场联赛申请试踢' + POSITION_LABELS[plan.to]
}

export function positionAction(w: WorldState, action: CareerAction) {
  const d = w.office?.retraining
  if (!d || keeperCommitment(w)) return null
  if (action.type === 'learnPosition') return learn(w, d, action.position)
  if (action.type === 'switchPosition') {
    return !d.plan && d.known.includes(action.position) ? change(w, d, action.position) : null
  }
  return planAction(w, d, action)
}

function planAction(w: WorldState, d: Retraining, action: CareerAction) {
  const plan = d.plan
  if (!plan) return null
  if (action.type === 'trialPosition') return request(w, plan)
  if (action.type === 'confirmPosition' && plan.minutes >= 30) return change(w, d, plan.to)
  if (action.type !== 'cancelPosition') return null
  delete d.plan
  return '已取消学习，保留既往试踢战报'
}

export function practicePosition(w: WorldState, focus: TrainingFocus) {
  const data = w.office?.retraining
  const plan = data?.plan
  if (!plan || focus === 'recovery' || !data) return
  const stamp = dailyId(w, 'position')
  if (data.last === stamp) return
  data.last = stamp
  const pace = (focus === 'tactical' ? 2 : 1) + (w.players[w.playerId].age >= 30 ? 1 : 0)
  plan.points = Math.min(positionGoal(plan.from, plan.to), plan.points + pace)
}

export function startTrial(w: WorldState, f: Fixture) {
  const plan = w.office?.retraining?.plan
  if (!plan?.requested || !f.competitionId.startsWith('league:') || w.players[w.playerId].injury) return
  plan.fixture = f.id
  w.players[w.playerId].position = plan.to
}

export function finishTrial(w: WorldState, report: MatchReport) {
  const data = w.office?.retraining
  const plan = data?.plan
  if (!data || !plan || plan.fixture !== report.fixtureId) return
  w.players[w.playerId].position = plan.from
  delete plan.fixture
  plan.requested = false
  if (!report.userPlayed || report.userMinutes <= 0) return
  plan.minutes += report.userMinutes
  plan.games.push(report.fixtureId)
  data.trials.unshift({ season: w.season, week: w.week, fixture: report.fixtureId, club: w.clubId,
    position: plan.to, minutes: report.userMinutes, rating: report.userRating })
  data.trials.length = Math.min(120, data.trials.length)
}
