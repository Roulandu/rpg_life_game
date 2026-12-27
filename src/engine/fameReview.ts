import { clamp, familyWeek, type Fame, type WorldState } from '../domain'
import { adjustRoleTrust } from './relationships'

export function fameNote(w: WorldState, d: Fame, text: string) {
  d.history.unshift(w.season + ' 第 ' + w.week + ' 周 · ' + text)
  if (d.history.length > 20) d.history.pop()
  return text
}

export function exposure(w: WorldState, points: number) {
  const d = w.office?.fame
  if (!d || !points) return
  const change = d.route === 'quiet' ? Math.ceil(points / 2) : points
  d.exposure = clamp(d.exposure + change, 0, 100)
  d.privacy = clamp(d.privacy - Math.ceil(change / 2), 0, 100)
}

export function interest(w: WorldState, change: number) {
  const feed = w.office?.publicity
  if (feed) feed.interest = clamp(feed.interest + change, -10, 10)
}

export function book(w: WorldState, d: Fame) {
  d.booked = familyWeek(w)
  d.duty = { due: d.booked + 1, fee: 40000 + d.exposure * 400 }
  fameNote(w, d, '下周日前需出席品牌活动，缺席会损失品牌兴趣和媒体声望。')
}

function reviewDuty(w: WorldState, d: Fame, now: number) {
  if (d.duty && now >= d.duty.due) {
    delete d.duty
    d.missed++
    interest(w, -3)
    const rep = w.players[w.playerId].reputation
    rep.media = Math.max(0, rep.media - 4)
    fameNote(w, d, '错过品牌活动，媒体声望 −4，品牌兴趣 −3。')
  }
  if (d.route === 'star' && !d.duty && now - (d.booked ?? now) >= 4) book(w, d)
}

function relatives(w: WorldState, d: Fame, now: number) {
  if (d.request && now >= d.request) {
    delete d.request
    adjustRoleTrust(w, 'family', -4)
    fameNote(w, d, '没有回复亲友的请求，家人信任 −4。')
  }
  if (d.exposure < 35 || d.request || (d.asked !== undefined && now - d.asked < 8)) return
  d.asked = now
  d.request = now + 2
  fameNote(w, d, '亲友看到你的新闻，想请你资助社区球队的客场路费。')
}

function pressure(w: WorldState, d: Fame) {
  const p = w.players[w.playerId]
  if (d.route === 'quiet') {
    d.exposure = Math.max(0, d.exposure - 5)
    d.privacy = Math.min(100, d.privacy + 6)
    p.morale = Math.min(100, p.morale + 1)
  } else exposure(w, 5)
  if (d.privacy < 25) {
    p.morale = Math.max(0, p.morale - 4)
    p.fitness = Math.max(0, p.fitness - 2)
    fameNote(w, d, '行程被围观，休息受影响，士气 −4、体能 −2。')
  }
}

export function reviewFame(w: WorldState) {
  const d = w.office?.fame
  const now = familyWeek(w)
  if (!d?.route || w.retired || d.reviewed === now) return
  d.reviewed = now
  pressure(w, d)
  reviewDuty(w, d, now)
  relatives(w, d, now)
}

export function fameDeadline(w: WorldState) {
  const d = w.office?.fame
  return w.day === 7 && (d?.duty?.due === familyWeek(w) || d?.request === familyWeek(w))
}
