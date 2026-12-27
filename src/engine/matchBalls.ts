import { ballGoals, type GameSnapshot, type MatchReport, type WorldState } from '../domain'

export function awardMatchBall(w: WorldState, m: MatchReport, game?: GameSnapshot) {
  const balls = w.office?.matchBalls
  if (!balls || !game || m.status !== 'final' || m.userGoals < 3) return
  if (game.id !== m.season + ':' + m.fixtureId || balls.some(b => b.game.id === game.id)) return
  const goals = ballGoals(m, w.playerId, game.ownId)
  if (goals.length !== m.userGoals) return
  balls.unshift({ game: { ...game }, goals })
}
