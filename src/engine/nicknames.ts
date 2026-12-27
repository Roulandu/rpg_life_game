import { clamp, nicknameFor, nicknameTitles, positionGroup } from '../domain'
import type { MatchReport, NickFact, WorldState } from '../domain'
import { adjustRoleTrust } from './relationships'

function teams(w: WorldState, m: MatchReport) {
  const home = m.homeId === w.clubId
  const national = w.international?.live?.tier
  return {
    teamId: national ? 'national:' + w.players[w.playerId].nationality + ':' + national : w.clubId,
    otherId: home ? m.awayId : m.homeId, team: home ? m.homeName : m.awayName,
    opponent: home ? m.awayName : m.homeName,
  }
}

function evidence(w: WorldState, m: MatchReport): NickFact {
  const home = m.homeId === w.clubId
  const side = home ? 'home' : 'away'
  const scored = home ? m.homeGoals : m.awayGoals
  const conceded = home ? m.awayGoals : m.homeGoals
  const ordered = [...m.goals].sort((a, b) => a.minute - b.minute)
  const ours = ordered.filter(g => g.side === side)
  const last = ordered.at(-1)
  const user = w.players[w.playerId]
  const data: NickFact = {
    fixture: m.fixtureId, season: m.season, week: m.week,
    ...teams(w, m), scored, conceded,
    goals: ours.filter(g => g.scorerId === user.id).map(g => g.minute),
    assists: ours.filter(g => g.assistId === user.id).map(g => g.minute),
    started: m.userStarted, minutes: m.userMinutes, rating: m.userRating ?? 0,
    line: positionGroup(m.userPosition ?? user.position),
  }
  if (last && last.side === side && last.scorerId === user.id && last.minute >= 85 && scored === conceded + 1) {
    data.winner = last.minute
  }
  return data
}

function acclaim(w: WorldState, key: keyof typeof nicknameTitles, f: NickFact, fresh: boolean) {
  if (fresh) {
    const rep = w.players[w.playerId].reputation
    rep.fanbase = clamp(rep.fanbase + 2, 0, 100)
    adjustRoleTrust(w, 'fan', 2)
  }
  w.news.unshift({
    id: 'nickname:' + f.season + ':' + f.fixture, kind: 'media', season: f.season, week: f.week, day: w.day,
    title: (fresh ? '球迷给你起了外号' : '看台再次响起') + '「' + nicknameTitles[key] + '」',
    body: f.team + ' ' + f.scored + '–' + f.conceded + ' ' + f.opponent +
      '。你出场 ' + f.minutes + ' 分钟，贡献 ' + f.goals.length + ' 球 ' + f.assists.length + ' 助攻。',
  })
  w.news = w.news.slice(0, 80)
}

export function recordNickname(w: WorldState, m: MatchReport) {
  const rows = w.office?.nicknames
  if (!rows || m.status !== 'final' || !m.userPlayed || m.userMinutes < 1) return
  const f = evidence(w, m)
  const key = nicknameFor(f)
  if (!key || rows.some(r => r.latest.fixture === f.fixture && r.latest.season === f.season)) return
  updateName(w, f, key)
}

function updateName(w: WorldState, f: NickFact, key: keyof typeof nicknameTitles) {
  const rows = w.office!.nicknames!
  const index = rows.findIndex(r => r.key === key)
  const old = index >= 0 ? rows.splice(index, 1)[0] : undefined
  rows.unshift({ key, count: (old?.count ?? 0) + 1, first: old?.first ?? f, latest: f })
  if (index !== 0) acclaim(w, key, f, !old)
}
