import { clamp, type MatchReport, type WorldState } from '../domain'
import { exposure } from './fameReview'
import { adjustRoleTrust } from './relationships'

type Impact = { media: number; fans: number; team: number; brand: number }
const openers = {
  humble: { text: '感谢队友，把功劳归给全队', media: 1, fans: 1, team: 2, brand: 1 },
  bold: { text: '公开争取主力，愿意接受考验', media: 4, fans: 2, team: -2, brand: 0 },
  provocative: { text: '放话要靠自己决定比赛', media: 6, fans: -2, team: -4, brand: -3 },
}
const replies = {
  credit: { text: '感谢队友，胜负属于全队', media: 1, fans: 1, team: 2, brand: 1 },
  pressure: { text: '主动承担压力，下一场我来扛', media: 3, fans: 3, team: -1, brand: 0 },
  challenge: { text: '公开质疑战术，希望改变打法', media: 5, fans: -2, team: -3, brand: -2 },
}

function signed(n: number) {
  return n > 0 ? '+' + n : String(n)
}

function feedback(w: WorldState, delta: Impact) {
  const publicView = w.office!.publicity!
  const rep = w.players[w.playerId].reputation
  const before = publicView.interest
  const media = clamp(rep.media + delta.media, 0, 100)
  const fans = clamp(rep.fanbase + delta.fans, 0, 100)
  const text = '媒体 ' + signed(media - rep.media) + ' · 球迷 ' + signed(fans - rep.fanbase)
  rep.media = media
  rep.fanbase = fans
  adjustRoleTrust(w, 'teammate', delta.team)
  adjustRoleTrust(w, 'fan', delta.fans)
  adjustRoleTrust(w, 'media', delta.media)
  publicView.interest = clamp(before + delta.brand, -10, 10)
  const label = delta.brand < 0 ? '品牌观望' : delta.brand > 0 ? '品牌认可' : '品牌中立'
  const room = delta.team < 0 ? '更衣室不满' : delta.team > 0 ? '更衣室支持' : '更衣室中立'
  return text + ' · ' + room + ' · ' + label + ' ' + signed(publicView.interest - before)
}

function publish(w: WorldState, id: string, text: string, delta: Impact) {
  const feed = w.office!.publicity!
  const { season, week, day } = w
  exposure(w, Math.abs(delta.media) * 2)
  const reaction = feedback(w, delta)
  feed.posts.unshift({ id, season, week, day, text, feedback: reaction })
  feed.posts = feed.posts.slice(0, 12)
  return text + '。' + reaction
}

export function interview(w: WorldState, id: string) {
  const o = w.office!
  if (o.statement || !Object.hasOwn(openers, id)) return null
  const choice = openers[id as keyof typeof openers]
  o.statement = { club: w.clubId, expires: w.season * w.totalWeeks + w.week + 1, bold: id === 'bold' }
  if (id === 'provocative') o.statement.provocative = true
  return publish(w, 'interview:' + w.season + ':' + w.week, choice.text, choice)
}

export function answerPress(w: WorldState, id: string) {
  const press = w.office!.press
  if (!press || press.response || !Object.hasOwn(replies, id)) return null
  const reply = replies[id as keyof typeof replies]
  press.response = publish(w, 'reply:' + press.fixture, reply.text, reply)
  return press.response
}

function followUp(r: MatchReport, good: boolean, style?: string) {
  switch (style) {
    case 'provocative':
      return good ? { text: '场上表现兑现了赛前豪言。', media: 3, fans: 5, team: 2, brand: 4 }
        : { text: '赛前豪言没能兑现，媒体提出质疑。', media: -4, fans: -4, team: -3, brand: -3 }
    case 'bold':
      return r.userStarted ? { text: '争取主力后获得首发。', media: 2, fans: good ? 2 : 0, team: 1, brand: good ? 2 : 0 }
        : { text: '争取主力后未能首发。', media: -1, fans: good ? 1 : -1, team: -2, brand: -1 }
    case 'humble':
      return { text: '赛前你感谢了全队，更衣室认可这份支持。', media: 1, fans: good ? 2 : 1, team: 1, brand: 1 }
    default:
      return { text: r.mediaReaction || '赛后采访开放，可回应本场表现。', media: 0, fans: 0, team: 0, brand: 0 }
  }
}

function consumeStatement(w: WorldState) {
  const s = w.office!.statement
  delete w.office!.statement
  if (!s || s.club !== w.clubId || s.expires < w.season * w.totalWeeks + w.week) return undefined
  return s.provocative ? 'provocative' : s.bold ? 'bold' : 'humble'
}

function performedWell(report: MatchReport) {
  return report.userPlayed && ((report.userRating ?? 0) >= 7 || report.userGoals + report.userAssists > 0)
}

export function postMatchReaction(w: WorldState, report: MatchReport) {
  const o = w.office
  if (!o || report.status !== 'final' || report.fixtureId.startsWith('national:')) return
  const id = 'reaction:' + report.fixtureId
  if (o.press?.fixture === report.fixtureId || o.publicity!.posts.some(p => p.id === id)) return
  const style = consumeStatement(w)
  const good = performedWell(report)
  const impact = followUp(report, good, style)
  const fan = !report.userPlayed ? '球迷期待你获得机会。' : good ? '看台上响起了你的名字。' : '球迷希望下场表现更好。'
  const room = impact.team < 0 ? '队友对赛前表态有些不满。' : '队友准备一起复盘。'
  o.press = { fixture: report.fixtureId, text: impact.text, fan, room }
  const body = publish(w, id, report.homeName + ' 对 ' + report.awayName + ' · ' + impact.text + fan, impact)
  if (!style) return
  w.news.unshift({ id, kind: 'media', title: '赛前表态有了回应', season: w.season, week: w.week, day: w.day, body })
  w.news = w.news.slice(0, 80)
}