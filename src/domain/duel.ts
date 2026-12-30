import { createRng } from '../lib'
import type { KeyMoment, KeyMomentOption } from './matchTypes'
import type { Player } from './types'

export const gifts = {
  burst: ['疾风起步', '带球和反抢更容易精准触球'],
  vision: ['空当猎手', '传切与助攻的精准区域更宽'],
  ice: ['冷静之心', '射门和补射时更容易命中死角'],
  shield: ['钢铁防线', '拦截、封堵与回防时扩大判定范围'],
  late: ['终场之星', '第 80 分钟以后扩大所有精准区域'],
} as const
export type Gift = keyof typeof gifts

export function talentChoices(seed: number): Gift[] {
  const bag = Object.keys(gifts) as Gift[]
  const rng = createRng(seed, 'academy:gift')
  return Array.from({ length: 3 }, () => bag.splice(rng.int(0, bag.length - 1), 1)[0])
}

export function duelProfile(player: Player, gift: Gift) {
  const a = player.attributes
  return { gift, burst: (a.dribbling + a.pace) / 2, vision: a.passing, ice: a.shooting,
    shield: player.position === 'GK' ? a.goalkeeping : a.defending }
}
export type DuelProfile = ReturnType<typeof duelProfile>

export function actionFamily(id: string) {
  const key = id.split(':')[2]
  if (['shoot', 'rebound'].includes(key)) return 'ice'
  if (['combine', 'square', 'launch', 'layoff', 'reset'].includes(key)) return 'vision'
  if (['dribble', 'press'].includes(key)) return 'burst'
  return 'shield'
}

export function touchTarget(m: KeyMoment, id: string) {
  const family = actionFamily(id)
  const rng = createRng(m.minute, m.id, id, 'aim')
  const skill = m.duel?.[family] ?? 50
  const gift = m.duel?.gift
  const boost = gift === family || (gift === 'late' && m.minute >= 80)
  const x = family === 'ice' ? 39 : rng.int(21, 39)
  const y = { ice: 23, vision: 42, burst: 53, shield: 57 }[family]
  return { x: rng.chance(0.5) ? x : 100 - x, y, radius: 4 + Math.round(skill / 15) + (boost ? 4 : 0), boost }
}

export function manualChoice(m: KeyMoment, base: KeyMomentOption, id: string, charged: boolean) {
  if (id === base.id) return base
  if (!m.duel || !id.startsWith(base.id + '@')) return
  const aim = parseAim(id.slice(base.id.length), charged)
  if (!aim) return
  const target = touchTarget(m, base.id)
  const distance = Math.hypot(+aim[1] - target.x, (+aim[2] - target.y) * 0.62)
  const clean = distance <= target.radius
  const quality = clean ? 0.16 : distance <= target.radius * 2 ? 0 : -0.21
  const chance = Math.min(0.98, Math.max(0.04, base.successChance + quality + (aim[3] ? 0.22 : 0)))
  const touch = clean ? '精准' : quality ? '偏离' : '擦边'
  const labelZh = (aim[3] ? '觉醒 · ' : '') + touch + ' · ' + base.labelZh
  return { ...base, id, labelZh, successChance: Math.round(chance * 100) / 100 }
}

function parseAim(raw: string, charged: boolean) {
  const aim = /^@([0-9]{1,3}),([0-9]{1,3})(!?)$/.exec(raw)
  if (!aim || +aim[1] > 100 || +aim[2] > 100 || (aim[3] && !charged)) return
  return aim
}
