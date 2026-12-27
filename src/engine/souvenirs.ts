import { competitionStage, displayName, fixtureDayOf, matchSides } from '../domain'
import type { Fixture, MatchReport, WorldState, CareerAction } from '../domain'

function stage(w: WorldState, f: Fixture) {
  const id = f.competitionId
  const tier = w.international?.live?.tier
  const label = tier ?? (id === 'continental' ? '洲际杯' : id.startsWith('cup:') ? '国内杯' : '联赛')
  return label + ' · ' + competitionStage(id, f.round)
}

function candidates(w: WorldState, m: MatchReport) {
  if (!m.userPlayed || m.userMinutes <= 0 || !m.lineups) return
  const home = m.homeId === w.clubId
  const self = m.lineups[home ? 'home' : 'away'].find(p => p.id === w.playerId)
  const options = m.lineups[home ? 'away' : 'home'].filter(p => !p.isUser).map(p => ({
    id: p.id, name: displayName(p), number: p.number, goals: m.goals.filter(g => g.scorerId === p.id).length,
  }))
  if (self && options.length) return { self, options }
}

export function offerSwap(w: WorldState, m: MatchReport) {
  const s = w.office?.souvenirs
  if (!s || m.status !== 'final') return
  delete s.offer
  if (m.season !== w.season || m.week > w.week) return
  const f = w.fixtures[m.fixtureId]
  const pool = candidates(w, m)
  const id = m.season + ':' + m.fixtureId
  if (!f || !pool || s.shirts.some(t => t.game.id === id)) return
  const { self, options } = pool
  s.offer = { options, game: {
    id, fixture: m.fixtureId, season: m.season, week: m.week, day: fixtureDayOf(f), stage: stage(w, f),
    ...matchSides(m, w.clubId), ownNumber: self.number,
  } }
}

export function swapShirt(w: WorldState, action: Extract<CareerAction, { type: 'swapShirt' }>) {
  const s = w.office?.souvenirs
  if (!s?.offer || action.game !== s.offer.game.id) return null
  const player = s.offer.options.find(p => p.id === action.id)
  if (!player) return null
  s.shirts.unshift({ game: s.offer.game, player })
  delete s.offer
  return '换到了' + player.name + '的 ' + player.number + ' 号球衣，已收入荣誉室。'
}
