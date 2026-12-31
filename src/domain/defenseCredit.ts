import type { KeyMoment } from './matchTypes'
import { sequenceView } from './sequence'
import { protectsGoal } from './situations'

/** 只还原已结算的防守，不把后续反抢或出球记成第一次扑救。 */
export function defenseCredit(m:KeyMoment) {
  if (!m.outcome || !protectsGoal(m)) return
  if (!m.sequence || m.sequence.length<2) return { won:m.outcome.success, delta:0 }
  const first=sequenceView({...m,sequence:m.sequence.slice(0,1)})?.last
  if (!first) return { won:m.outcome.success, delta:0 }
  const outlet=first.success && first.stage==='counter' ? m.outcome.success : undefined
  const delta=first.success ? first.option.ratingOnSuccess : first.option.ratingOnFail
  return {won:first.success,delta,outlet}
}
