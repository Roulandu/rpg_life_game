import { competitionStage, displayName, fixtureDayOf, matchSides, worldStage } from '../domain'
import type { GameSnapshot, Fixture, MatchReport, WorldState, CareerAction } from '../domain'

function stage(w: WorldState, f: Fixture) {
  if (f.id.startsWith('national:world:')) return '世界大赛 · ' + worldStage(f.week)
  const id = f.competitionId
  const tier = w.international?.live?.tier
  const label = tier ?? (id === 'continental' ? '洲际杯' : id.startsWith('cup:') ? '国内杯' : '联赛')
  return label + ' · ' + competitionStage(id, f.round)
}

export function matchSnapshot(w: WorldState, m: MatchReport): GameSnapshot | undefined {
  if (m.status !== 'final' || !m.userPlayed || m.userMinutes <= 0) return
  if (m.season !== w.season || m.week > w.week) return
  const f = w.fixtures[m.fixtureId]
  const self = m.lineups?.[m.homeId === w.clubId ? 'home' : 'away'].find(p => p.id === w.playerId)
  if (!f || !self) return
  return {
    id: m.season + ':' + m.fixtureId, fixture: m.fixtureId, season: m.season, week: m.week,
    day: fixtureDayOf(f), stage: stage(w, f), ...matchSides(m, w.clubId), ownNumber: self.number,
  }
}

export function offerSwap(w: WorldState, m: MatchReport, game = matchSnapshot(w, m)) {
  const s = w.office?.souvenirs
  if (!s || m.status !== 'final') return
  delete s.offer
  if (!game || !m.lineups || s.shirts.some(t => t.game.id === game.id)) return
  const options = m.lineups[m.homeId === w.clubId ? 'away' : 'home'].filter(p => !p.isUser).map(p => ({
    id: p.id, name: displayName(p), number: p.number, goals: m.goals.filter(g => g.scorerId === p.id).length,
  }))
  if (options.length) s.offer = { options, game }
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
