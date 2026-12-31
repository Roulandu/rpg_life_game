import { inheritedLesson, primePaths, type PrimeRoute, type WorldState } from '../domain'
import { grantExp } from './growth'
import { trainMove } from './moveProgress'

export function claimPrime(w: WorldState, route: PrimeRoute) {
  const book = w.office?.prime
  if (!book || book.some(r => r.season === w.season)) return null
  const path = primePaths(w).find(r => r.id === route && r.done)
  if (!path) return null
  book.push({ season: w.season, route })
  const gain = grantExp(w, 12, 'event')
  return path.name + ' · 本季目标达成，经验 +' + gain
}

export function studyLegacy(w: WorldState) {
  const lesson = inheritedLesson(w)
  if (!lesson) return null
  const { move, mentor } = lesson
  trainMove(w, w.players[w.playerId], move, 1, 'mentor')
  w.eventOnceUsed = [...w.eventOnceUsed, 'legacy:study'].sort()
  return '复盘' + mentor + '的招牌，' + move.nameZh + '修炼 +1 格'
}
