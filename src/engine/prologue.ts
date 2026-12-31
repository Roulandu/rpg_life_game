import {
  MOVES, MOVE_PROGRESS_PER_LEVEL, moveFitsPosition, moveLevelGatePassed, positionGroup,
  type Player, type Rival, type WorldState,
} from '../domain'
import { trainMove } from './moveProgress'

const lesson = { GK: 'goalkeeping', DEF: 'defending', MID: 'passing', FWD: 'shooting' }

export function firstLesson(p: Player) {
  const family = lesson[positionGroup(p.position)]
  const choices = MOVES.filter(m => m.family === family && moveFitsPosition(m, p.position)
    && m.unlock.via.includes('specialization') && moveLevelGatePassed(m, p))
  const move = choices.find(m => m.rarity === 'rare') ?? choices[0]
  if (!move) throw new Error('没有适合这个位置的首训课程')
  return move
}

export function finishAcademy(w: WorldState, rival: Rival) {
  const p = w.players[w.playerId]
  const peer = w.players[rival.id]
  if (!w.office || w.week !== 1 || w.day !== 1 || p.moves?.length || w.lastMatch) throw new Error('首训仅限建档')
  if (!peer || peer.clubId === w.clubId || peer.nameZh !== rival.name) throw new Error('试训对手不匹配')
  const move = firstLesson(p)
  w.eventOnceUsed = [...w.eventOnceUsed, 'academy:firstLesson'].sort()
  w.office.rival = rival
  trainMove(w, p, move, MOVE_PROGRESS_PER_LEVEL, 'specialization')
  w.weekPlan = { ...w.weekPlan, specialization: move.id }
}
