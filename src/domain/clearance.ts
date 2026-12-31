import type { KeyMoment, KeyMomentOption } from './matchTypes'

export function groundExit(m: KeyMoment) {
  return m.kind === 'clearance' && m.id.includes(':exit:')
}

export function clearanceAction(m: KeyMoment, id: string) {
  if (!groundExit(m) || !/^(kick|seq):1:/.test(id)) return
  const key = id.split('@')[0].split(':')[2]
  if (['calm','link','safe','block'].includes(key)) return 'short'
  if (['hoof','touchline','anticipate','solo'].includes(key)) return 'long'
  return 'turn'
}

export function longClearance(o: KeyMomentOption, id: string, power: number) {
  const hit = power >= 70 && power <= 94
  const result = power < 70 ? '没踢远' : power > 94 ? '用力过猛，出了边线' : '越过第一道逼抢'
  return { ...o, id, labelZh:o.labelZh+' · '+result, successChance:Number(hit) }
}
