import { z } from 'zod'
import { overall } from './attributes'
import { moveById, moveFitsPosition, moveLevelOf } from './moveQueries'
import type { WorldState } from './types'

const route = z.enum(['core', 'home', 'country', 'mentor'])
export type PrimeRoute = z.infer<typeof route>
export const primeSchema = z.array(z.object({ season: z.number().int().positive(), route }).strict())
  .max(60).refine(rows => new Set(rows.map(r => r.season)).size === rows.length)

function loyal(w: WorldState) {
  const moves = w.office?.transfers ?? []
  if (moves.some(t => ['签约', '租借', '归队', '免签报到'].includes(t.kind) && t.fromId !== t.toId)) return false
  return w.seasonSummaries.every(s => s.clubId === w.clubId)
}

export function veteran(w: WorldState) {
  const changed = w.office?.retraining?.changes.some(c => c.veteran && c.season === w.season)
  const taught = w.office?.signature?.design?.students.some(s => s.season === w.season)
  return w.players[w.playerId].age >= 30 && !!(changed || taught)
}

function targets(w: WorldState) {
  const games = (w.office?.chronicle?.games ?? []).filter(g => g.season === w.season && g.club === w.clubId && g.minutes)
  const stars = games.filter(g => g.rating >= 7.5).length
  const club = w.clubs[w.clubId]
  const caps = (w.international?.matches ?? []).filter(m => m.season === w.season && m.tier === '成年队')
  const minutes = caps.reduce((sum, m) => sum + m.minutes, 0)
  return { games, stars, club, minutes }
}

export function primePaths(w: WorldState) {
  const p = w.players[w.playerId]
  if (w.retired || (overall(p) < 85 && p.age < 30)) return []
  const { games, stars, club, minutes } = targets(w)
  const rows: { id: PrimeRoute; name: string; detail: string; done: boolean }[] = [
    { id: 'core', name: '豪门核心', detail: '球队声望 ' + club.reputation + '/80 · 本季 7.5 分以上 ' + stars + '/8 场',
      done: club.reputation >= 80 && stars >= 8 },
    { id: 'home', name: '一人一城', detail: (loyal(w) ? '始终效力本队' : '已有跨队经历') + ' · 本季 ' + games.length + '/20 场',
      done: loyal(w) && games.length >= 20 },
    { id: 'country', name: '国家队领袖', detail: '成年队本季上场 ' + minutes + '/270 分钟', done: minutes >= 270 },
    { id: 'mentor', name: '晚年转型', detail: '30 岁后本季完成老将换位或传授一次招牌', done: veteran(w) },
  ]
  return rows
}

export function inheritedLesson(w: WorldState) {
  const history = w.office?.heritage
  if (!history || history.origin !== 'school' || w.retired || w.eventOnceUsed.includes('legacy:study')) return
  if (!w.office?.growth?.last) return
  return findLesson(w)
}

function findLesson(w: WorldState) {
  const p = w.players[w.playerId]
  for (const a of [...w.office!.heritage!.ancestors].reverse()) {
    if (!a.school || !a.technique) continue
    for (const id of [a.technique.first, a.technique.second]) {
      const move = moveById(id)
      if (move && moveFitsPosition(move, p.position) && !moveLevelOf(p, id)) return { move, mentor: a.name }
    }
  }
}
