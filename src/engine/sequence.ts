import { saveScene, aimedOption, manualChoice, sequenceView, type KeyMoment, type KeyMomentOption, type MatchReport, type MatchSide } from '../domain'

export function findAction(m: KeyMoment, id: string) {
  if (id.startsWith('seq:')) {
    const view = sequenceView(m)
    const option = view?.options.find(o => o.id === id.split('@')[0])
    return view && option && manualChoice(m, option, id, view.charged, view.active)
  }
  if (!m.sequence?.length && id.includes('@')) return aimedOption(m, id)
  if (!m.sequence?.length) return m.options.find(o => o.id === id)
}

export function automaticAction(m: KeyMoment) {
  if (!m.sequence?.length) return m.defaultOptionId
  const choices = sequenceView(m)?.options ?? []
  return choices.sort((a, b) => b.successChance - a.successChance)[0]?.id
}

function setPossession(report: MatchReport, side: MatchSide, own: boolean, loose: boolean) {
  const possession = own ? side : side === 'home' ? 'away' : 'home'
  const distance = loose ? 0.93 : own ? 0.77 : 0.42
  report.liveState = { possession, ballX: side === 'home' ? distance : 1 - distance }
}

export function countShot(report: MatchReport, m: KeyMoment, own: MatchSide, success: boolean) {
  if (m.kind !== 'save' || (m.sequence?.length ?? 0) > 1 || saveScene(m) !== 'close') return
  const stats = report.stats?.[own === 'home' ? 'away' : 'home']
  if (!stats) return
  stats.shots++
  if (success) stats.shotsOnTarget++
}

export function advanceSequence(report: MatchReport, m: KeyMoment, action: KeyMomentOption, side: MatchSide) {
  if (!action.id.startsWith('seq:')) return { roll: m.roll, text: '' }
  m.sequence!.push(action.id)
  const view = sequenceView(m)!
  const { success, roll } = view.last!
  countShot(report,m,side,success)
  const stats = report.stats?.[side]
  // 进球和助攻交给 recordGoal。这里仅记扑出和偏出的射门。
  if (stats && action.goalOnSuccess && !success) {
    stats.shots += 1
    if (view.stage === 'loose') stats.shotsOnTarget += 1
  }
  const loose = view.stage === 'loose'
  const own = loose || (success && !action.id.split('@')[0].endsWith(':recover'))
  setPossession(report, side, own, loose)
  if (view.stage !== 'done') return null
  return { roll, text: view.history.join('，') + '。' }
}
