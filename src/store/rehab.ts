import type { WorldState } from '../domain'
import { officeDeadline, type DayResult, type FastForwardResult } from '../engine'

export function rehabDecision(w:WorldState) {
  return Object.values(w.events).find(e=>e.status==='open' && e.blocking && e.season===w.season)
}

export function rehabBlock(w:WorldState) {
  if (!w.players[w.playerId].injury) return '当前没有伤病，可以正常参加训练。'
  if (rehabDecision(w)) {
    return '有待办消息需要你决定。处理后可继续康复。'
  }
  if (officeDeadline(w)) return '今天有重要约定或截止事项，请先查看生涯安排。'
}

export function shouldPause(day:DayResult,rehab:boolean) {
  if (day.seasonTransition || day.world.retired || day.live) return true
  if (!rehab) return !day.quiet
  if (rehabBlock(day.world)) return true
  if (day.stopReason!=='matchday') return !day.quiet
  return day.match?.status!=='final' || day.match.userPlayed
}

export function recoveryUpdate(w:WorldState,fast:FastForwardResult) {
  const missed=fast.days.filter(d=>d.stopReason==='matchday' && d.match?.status==='final' && !d.match.userPlayed)
  const progress='康复 '+fast.days.length+' 天'+(missed.length?' · 缺席 '+missed.length+' 场':'')
  const reason=w.players[w.playerId].injury ? rehabBlock(w) || '遇到重要日程，康复暂停' : '伤愈，重新加入合练'
  return progress+' · '+reason
}
