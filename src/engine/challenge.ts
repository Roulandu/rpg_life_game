import { absoluteDay, challenges, cupQualified, leaguePosition, nextWorldCup } from '../domain'
import type { Challenge, ChallengeId, WorldState } from '../domain'

type SeasonEnd = { relegated: boolean; awards: string[]; position?: number }
type Check = { w: WorldState; c: Challenge; end?: SeasonEnd; closing: boolean }
type Outcome = [progress: string, won: boolean, expired: boolean]

function contract({ w, closing }: Check): Outcome {
  const deal = w.office?.transfers?.find(t => t.kind === '签约' || t.kind === '续约')
  const day = absoluteDay(w.week, w.day)
  const apps = w.players[w.playerId].seasonStats.appearances
  const text = deal ? deal.kind + ' · ' + deal.to : '出场 ' + apps + '/3 · 也可直接正式转会'
  return ['第 ' + day + '/90 天 · ' + text, !!deal && day <= 90, day > 90 || (closing && day === 90)]
}

function starts({ w, c, end }: Check): Outcome {
  const count = w.players[w.playerId].seasonStats.starts
  const target = c.id === 'bench' ? 10 : 15
  const years = c.id === 'bench' ? 1 : 2
  const year = w.season - c.season + 1
  return ['第 ' + year + '/' + years + ' 季 · 首发 ' + count + '/' + target, count >= target, !!end && year >= years]
}

function rescue({ w, end }: Check): Outcome {
  const rank = end?.position ?? leaguePosition(w, w.clubId)
  const state = end ? (end.relegated ? '已降级' : '保级成功') : '第 ' + w.week + ' 轮'
  return [state + ' · 联赛第 ' + rank + ' 名', !!end && !end.relegated, !!end]
}

function nation({ w, c }: Check): Outcome {
  const year = nextWorldCup(c.season)
  const cup = w.office?.worldCups?.find(t => t.season === year)
  const games = cup?.games.slice(0, 30).filter(g => g.played && g.score).length ?? 0
  const qualified = cup ? cupQualified(cup) : []
  const through = qualified.includes('CHN')
  const result = qualified.length ? (through ? '已晋级' : '未晋级') : '争夺八强'
  return [year + ' · 资格赛出场 ' + games + ' 次 · ' + result, games > 0 && through, qualified.length > 0 || w.season > year]
}

function money({ w, c, end }: Check): Outcome {
  const net = w.finance.balance - (w.finance.debt ?? 0) - c.initialCash
  const count = w.players[w.playerId].seasonStats.starts
  return ['净增 £' + Math.floor(net / 100) + '/18,000 · 首发 ' + count + '/12', net >= 1800000 || count >= 12, !!end]
}

function keeper({ w, closing }: Check): Outcome {
  const day = absoluteDay(w.week, w.day)
  const count = w.players[w.playerId].seasonStats.starts
  const done = day > 56 || (day === 56 && closing)
  return ['第 ' + day + '/56 天 · 首发 ' + count + '/5', done && day <= 56 && count >= 5, done]
}

function dance({ w, end }: Check): Outcome {
  const title = end?.awards.find(item => item.endsWith('冠军'))
  return [title ?? (w.retired ? '退役时未夺冠' : w.season + ' 赛季 · 追逐冠军'), !!title, !!w.retired]
}

const judge: Record<ChallengeId, (check: Check) => Outcome> = {
  contract, comeback: starts, rescue, bench: starts, nation, money, keeper, dance,
}

function leftClub(w: WorldState, c: Challenge) {
  return ['rescue', 'bench', 'keeper'].includes(c.id) && c.club !== w.clubId
}

export function updateChallenge(w: WorldState, closing = false, end?: SeasonEnd) {
  const c = w.office?.challenges?.current
  if (c?.status !== 'active') return
  const left = leftClub(w, c)
  const [text, won, expired] = judge[c.id]({ w, c, end, closing })
  c.progress = left ? '提前离开原俱乐部' : text
  if (!won && !expired && !left && !w.retired) return
  conclude(w, c, won && !left)
}

function conclude(w: WorldState, c: Challenge, success: boolean) {
  c.status = success ? 'won' : 'lost'
  c.finished = w.season
  const title = challenges[c.id][0] + (c.status === 'won' ? ' · 挑战成功' : ' · 挑战未达成')
  w.news.unshift({ id: 'challenge:' + c.id, season: w.season, week: Math.min(w.week, w.totalWeeks),
    kind: 'club', title, body: c.progress })
}
