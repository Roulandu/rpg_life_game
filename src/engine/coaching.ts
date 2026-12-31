import { trainMove } from './moveProgress'
import { MOVES, MOVE_PROGRESS_PER_LEVEL, moveFitsPosition, moveLevelGatePassed, moveLevelOf } from '../domain'
import { ATTR_LABELS, coachPlan, coachPreference, coachProfile, nameZhFor, nationalPools, nationOf } from '../domain'
import type { Club, Coach, TrainingFocus, WorldState } from '../domain'
import { createRng } from '../lib'
import { dailyId } from './dayContext'
import { adjustRelationship, getRelationshipByRole } from './relationships'
import { cancelAppointment } from './contactMemory'

function announce(w: WorldState, title: string, body: string) {
  w.news.unshift({
    id: dailyId(w, 'coach', title), season: w.season, week: w.week, day: w.day, kind: 'club', title, body,
  })
  w.news = w.news.slice(0, 80)
}

export function acceptPlan(w: WorldState, id: string) {
  const c = w.office?.coaching
  if (!c || w.clubs[w.clubId].coach.id !== id || coachPlan(w)) return null
  c.plans.push({ id, club: w.clubId, lessons: 0 })
  return '接受主帅的角色转型计划 · ' + coachProfile(w.seed, id).role
}

function teach(w: WorldState, focus: TrainingFocus) {
  const p = w.players[w.playerId]
  const families = { physical: ['aerial', 'tempo'], technical: ['dribbling', 'shooting'], tactical: ['defending', 'passing'] }
  const options = MOVES.filter(m => moveFitsPosition(m, p.position) && moveLevelGatePassed(m, p) &&
    !moveLevelOf(p, m.id) && m.unlock.via.includes('specialization'))
  const move = options.find(m => focus !== 'recovery' && families[focus].includes(m.family)) ?? options[0]
  if (!move) return ''
  trainMove(w, p, move, MOVE_PROGRESS_PER_LEVEL, 'specialization')
  return '主帅亲授' + move.nameZh + '。'
}

export function coachingLesson(w: WorldState, focus: TrainingFocus) {
  const info = coachProfile(w.seed, w.clubs[w.clubId].coach.id)
  if (info.focus !== focus) return 1
  const plan = coachPlan(w)
  const stamp = dailyId(w, 'lesson')
  if (!plan || plan.lessons >= 6 || plan.last === stamp) return 1.08
  plan.last = stamp
  plan.lessons++
  const done = plan.lessons === 6
  adjustRelationship(getRelationshipByRole(w, 'coach'), done ? 3 : 1)
  if (done) {
    const attrs = w.players[w.playerId].attributes
    const before = attrs[info.attr]
    attrs[info.attr] = Math.min(96, before + 1)
    const delta = Math.round((attrs[info.attr] - before) * 100) / 100
    announce(w, '角色转型完成 · ' + info.role, ATTR_LABELS[info.attr] + ' +' + delta + '，本任主帅选人评分 +2。' + teach(w, focus))
  }
  return 1.08
}

function successor(w: WorldState, club: Club): Coach {
  const rng = createRng(w.seed, 'succession', club.id, w.season, w.week)
  const country = nationOf(club.countryCode)
  const pool = nationalPools[country] ?? nationalPools['英格兰']
  const build = () => {
    const first = rng.pick(pool.first)
    const last = rng.pick(pool.last)
    return ['中国', '日本', '韩国'].includes(country) ? last + first : first + ' ' + last
  }
  let name = build()
  for (let i = 0; i < 10 && name === club.coach.name; i++) name = build()
  const prefix = ['coach', club.id, w.season, w.week, ''].join(':')
  const prev = coachProfile(w.seed, club.coach.id)
  const index = rng.pick([0, 1, 2, 3, 4, 5].filter(n => coachProfile(w.seed, prefix + n) !== prev))
  return { id: prefix + index, name, nameZh: nameZhFor(name, country), style: club.style,
    age: rng.int(38, 62), quality: rng.int(10, 18) }
}

function reviewReason(w: WorldState, club: Club) {
  const games = Object.values(w.fixtures).filter(f => f.competitionId === club.leagueId && f.status === 'played' &&
    f.season === w.season && f.week <= w.week && [f.homeId, f.awayId].includes(club.id))
    .sort((a, b) => b.round - a.round).slice(0, 6)
  if (games.length < 6) return
  let points = 0
  for (const game of games) {
    const diff = (game.homeGoals! - game.awayGoals!) * (game.homeId === club.id ? 1 : -1)
    points += diff > 0 ? 3 : diff === 0 ? 1 : 0
  }
  if (points <= 4) return '战绩低迷'
  if (w.week !== 38) return
  const tenured = [1, 2].every(n => w.seasonSummaries.some(s => s.season === w.season - n && s.clubId === club.id))
  const recent = w.office!.coaching!.changes.some(r => r.club === club.id && r.season >= w.season - 2)
  if (tenured && !recent) return '任期届满'
}

export function reviewCoach(w: WorldState) {
  const c = w.office?.coaching
  const week = w.week
  if (!c || (week !== 12 && week !== 24 && week !== 38)) return
  const club = w.clubs[w.clubId]
  if (c.changes.some(r => r.club === club.id && r.season === w.season && r.week === week)) return
  const reason = reviewReason(w, club)
  if (!reason) return
  const previous = club.coach
  const coach = successor(w, club)
  const person = getRelationshipByRole(w, 'coach')
  if (person) {
    cancelAppointment(w, person, club.id, '换帅')
    delete w.relationships[person.id]
  }
  club.coach = coach
  const info = coachProfile(w.seed, coach.id)
  const id = 'rel:coach:' + coach.id
  const trust = 50 + 2 * coachPreference(w.players[w.playerId], info)
  w.relationships[id] = { id, role: 'coach', name: coach.name, nameZh: coach.nameZh, tension: 0, trust,
    summary: '新帅看重' + ATTR_LABELS[info.attr] + '，可以接受他的角色转型计划。' }
  c.changes.unshift({ club: club.id, season: w.season, week, before: previous.nameZh, after: coach.nameZh,
    previous: previous.id, id: coach.id, reason })
  announce(w, '俱乐部换帅 · ' + reason, previous.nameZh + '离任，' + coach.nameZh + '上任。新帅属于' + info.title + '，首发重新竞争。')
}
