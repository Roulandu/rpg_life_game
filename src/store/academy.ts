import { selectLineup, duelProfile, positionGroup, academyTrial, sequenceView, talentChoices, type CareerCreateOptions, type WorldState } from '../domain'
import { firstLesson, finishAcademy } from '../engine'
import { generateWorld } from '../world'

export function academyPreview(options: CareerCreateOptions) {
  const w = generateWorld({ ...options, clubId: 'club:ENG:2:04' }, '2026-08-01T00:00:00.000Z')
  const rival = w.office!.rival!
  const clubs = Object.values(w.clubs).filter(c => c.id !== w.players[rival.id].clubId)
    .sort((a, b) => b.strength.overall - a.strength.overall)
  const second = clubs.filter(c => c.tier === 2)
  const offers = [clubs.find(c => c.tier === 1)!, second[0], second[second.length - 1]]
  const p = w.players[w.playerId]
  const peer = w.players[rival.id]
  const gift = options.gift ?? talentChoices(w.seed)[0]
  const trial = academyTrial(1, gift, ['GK', 'DEF'].includes(positionGroup(p.position)))
  trial.duel = duelProfile(p, gift, peer, peer)
  trial.duel.field!.technique = true
  return { rival, trial, offers, lesson: firstLesson(p) }
}

export function enroll(w: WorldState, options: CareerCreateOptions, paths: string[][]) {
  const { rival, offers, trial } = academyPreview(options)
  const gift = options.gift
  if (!gift || !talentChoices(w.seed).includes(gift) || !offers.some(c => c.id === w.clubId)) throw new Error('试训邀请无效')
  const valid = [0, 1].every(turn => {
    const m = turn ? trial : academyTrial(0, 'burst', false)
    return sequenceView({ ...m, sequence: paths[turn] })?.stage === 'done'
  })
  if (!valid || paths.length !== 2 || options.challenge) throw new Error('试训尚未完成')
  finishAcademy(w, rival)
  const team = selectLineup(w.clubs[w.clubId], w.players)
  const mate = team.find(p => !p.isUser && p.position !== 'GK' && !p.injury && p.position !== w.players[w.playerId].position)
  const last = sequenceView({ ...trial, sequence: paths[1] })!.last!
  const tier = (['elite', 'promotion', 'town'] as const)[offers.findIndex(c => c.id === w.clubId)]
  w.office!.pitch = { mode: 'manual', tier, club: w.clubId, partner: mate?.id, memories: [],
    trial: { path: [...paths[1]], line: last.line, success: last.success,
      scored: last.success && !!(last.option.goalOnSuccess || last.option.assistOnSuccess) } }
}
