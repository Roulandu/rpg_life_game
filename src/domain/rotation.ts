import type { WorldState } from './types'
import { createRng } from '../lib'

/** 三球选拔只使用当前赛程，不消费正式比赛的随机流。 */
function unavailable(w: WorldState) {
  return w.retired || w.players[w.playerId].injury || w.international?.live?.tier || w.lastMatch?.status === 'live'
}

export function audition(w: WorldState) {
  const pitch = w.office?.pitch
  const latest = pitch?.memories[0]
  if (!pitch?.trial || !latest || latest.rotation || latest.club !== w.clubId || unavailable(w)) return
  if (pitch.club !== w.clubId || latest.season !== w.season) return
  const rng = createRng(w.seed, 'rotation', latest.season, latest.match)
  return Array.from({ length: 3 }, () => {
    const [open, mark, cover] = rng.shuffle([0, 1, 2])
    return { open, mark, cover, side: rng.chance(0.5) ? 1 : -1 }
  })
}

export function passAudition(w: WorldState, reads: number[]) {
  const tasks = audition(w)
  if (!tasks || !Array.isArray(reads) || reads.length !== tasks.length) return false
  if (tasks.some((_, i) => ![0, 1, 2].includes(reads[i]))) return false
  return tasks.filter((task, i) => task.open === reads[i]).length >= 2
}
