import type { Gift } from './duel'
import type { KeyMoment } from './matchTypes'

export function academyTrial(turn: number, gift: Gift, defending: boolean): KeyMoment {
  const id = 'trial-' + turn
  return {
    id, minute: 80, kind: defending ? 'duel' : 'throughBall', titleZh: '青训对抗', promptZh: '',
    options: [{ id, labelZh: '试训', successChance: 0.55, ratingOnSuccess: 0, ratingOnFail: 0,
      descriptionZh: '', moraleOnSuccess: 0, moraleOnFail: 0 }],
    defaultOptionId: id, sequence: [], roll: [0.52, 0.75, 0.63, 0.3][turn % 4],
    duel: { gift, vision: 61, burst: 64, ice: 55, shield: 59,
      field: { role: defending ? 'DEF' : gift === 'vision' ? 'MID' : 'FWD', fitness: 87,
        pressure: turn % 2 ? 82 : 54, keeper: 74, carry: 0, technique: true } },
  }
}

export function awaitingDebut(w: import('./types').WorldState) {
  const p = w.players[w.playerId]
  return w.eventOnceUsed.includes('academy:firstLesson') && !w.office?.growth?.last &&
    !p.seasonStats.appearances && !p.history.length
}
