import {baitSide} from './opponentRead'
import {boxWindow} from './aerialMark'
import {gloveResult} from './goalPlane'
import {jockeyResult} from './marking'
import { carriesBall, dribbleResult } from './footwork'
import { distribute, keeperOutlet } from './keeperOutlet'
import { sidelineResult, clearanceAction, longClearance } from './clearance'
import { fieldTouch, lanePass, readPass } from './lanes'
import { liveShot, shotResult } from './shotRead'
import { masteryBonus, type Style } from './mastery'
import { positionGroup } from './attributes'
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

export interface PitchState {
  role: ReturnType<typeof positionGroup>
  fitness: number
  pressure: number
  keeper: number
  carry: number
  style?: Style
  technique: boolean
}

export function duelProfile(player: Player, gift: Gift, marker?: Player | null, keeper?: Player | null) {
  const a = player.attributes
  const field: PitchState = {
    role: positionGroup(player.position), fitness: player.fitness,
    pressure: marker?.attributes.defending ?? 55, keeper: keeper?.attributes.goalkeeping ?? 55,
    carry: 0, technique: !!player.moves?.some(move => move.level > 0),
  }
  return { gift, field, burst: (a.dribbling + a.pace) / 2, vision: a.passing, ice: a.shooting,
    shield: player.position === 'GK' ? a.goalkeeping : a.defending }
}
export type DuelProfile = Omit<ReturnType<typeof duelProfile>, 'field'> & { field?: PitchState; legacy?: boolean }

export function actionFamily(id: string) {
  const key = id.split(':')[2]
  if (key === 'master') return 'vision'
  if (['shoot', 'rebound', 'long', 'arc', 'masterShot', 'panenka', 'lob', 'dip', 'curl', 'lowCorner', 'power'].includes(key)) return 'ice'
  if (['link', 'safe', 'combine', 'split', 'square', 'launch', 'layoff', 'reset'].includes(key)) return 'vision'
  if (['solo', 'dribble', 'press', 'masterRun'].includes(key)) return 'burst'
  return 'shield'
}

export function timedDefense(m: KeyMoment, id: string) {
  if(m.id.includes(':chase:') && /^seq:\d+:(press|recover)$/.test(id))return true
  if (!m.id.startsWith('km:defense:')) return false
  return /^(seq|kick):1:/.test(id) || (m.id.includes(':retry:') && /^seq:2:(press|recover)$/.test(id))
}

function skillBoost(m: KeyMoment, family: string) {
  const gift = m.duel?.gift
  return gift === family || (gift === 'late' && m.minute >= 80)
}

export function touchTarget(m: KeyMoment, id: string) {
  const family = actionFamily(id)
  if (timedDefense(m, id)) return defenseTarget(m, id)
  const rng = createRng(m.minute, m.id, id, 'aim')
  const skill = m.duel?.[family] ?? 50
  const boost = skillBoost(m, family)
  const mastery = masteryBonus(m.duel?.field?.style, family)
  const x = family === 'ice' ? 39 : rng.int(21, 39)
  const y = { ice: id.startsWith('kick:') ? 17 : 23, vision: 42, burst: 53, shield: 57 }[family]
  return { x: rng.chance(0.5) ? x : 100 - x, y, radius: 4 + mastery + Math.round(skill / 15) + (boost ? 4 : 0), boost }
}

function defenseTarget(m: KeyMoment, id: string) {
  const phase = id.startsWith('seq:2:') ? 'second' : 'shot'
  const bait=phase==='shot'?baitSide(m):0
  const left = bait ? bait>0 : createRng(m.minute, m.id, phase, 'aim').chance(0.5)
  const ability = m.duel?.shield ?? 50
  const mastery = masteryBonus(m.duel?.field?.style, 'shield')
  const boost = skillBoost(m, 'shield')
  const radius = 4 + mastery + Math.round(ability / 15) + (boost ? 4 : 0)
  return { x: left ? 30 : 70, y: 57, radius, boost }
}

function idealPower(family: string, id: string) {
  if (family === 'ice') return id.endsWith(':long') ? 90 : 78
  return family === 'vision' ? 58 : 65
}

function contactBeat(m:KeyMoment,id:string,covered:boolean) {
  if (!m.id.includes(':tempo:')) return covered ? 40 : 55
  const attack = id.startsWith('seq:2:') ? 'second' : 'first'
  return createRng(m.minute,m.id,attack,'tempo').int(covered?29:39,covered?69:80)
}

export function controlWindow(m: KeyMoment, id: string) {
  const family = actionFamily(id)
  const { x, radius } = touchTarget(m, id)
  const field = m.duel?.field
  const shot = family === 'ice'
  const pressure = (shot ? field?.keeper : field?.pressure) ?? 55
  const covered = pressure >= (m.minute >= 80 ? 60 : 75)
  const run = x < 50 ? '左' : '右'
  const power = idealPower(family, id)
  const timing = contactBeat(m,id,covered)
  const curve = shot && covered ? (x < 50 ? 25 : 75) : 50
  return { power, timing, curve, covered, run, radius, pressure }
}

export function parseTouch(id: string) {
  const parts = id.split('@')
  if (parts.length !== 2) return
  const raw = parts[1].replace(/!$/, '').split(',')
  if (![2, 5].includes(raw.length) || raw.some(n => !/^[0-9]{1,3}$/.test(n) || +n > 100)) return
  const [x, y, power, timing, curve] = raw.map(Number)
  return { x, y, power, timing, curve, awake: id.endsWith('!'), advanced: raw.length === 5 }
}

type Touch = NonNullable<ReturnType<typeof parseTouch>>

function countersPress(m: KeyMoment, id: string) {
  return (m.duel?.field?.style?.rank ?? 0) >= 4 && id.includes(':master')
}

function execution(m: KeyMoment, id: string, aim: Touch) {
  const w = controlWindow(m, id)
  const skill = m.duel![actionFamily(id)]
  const gap = Math.abs(aim.timing - w.timing)
  const strong = Math.abs(aim.power - w.power) <= 14
  const clean = gap <= w.radius + 3
  const bends = Math.abs(aim.curve - w.curve) <= 14
  const read = w.covered && !bends && !countersPress(m, id)
  const delta = (strong ? 0.03 : -0.07) + (clean ? 0.05 : -0.08) + (bends ? 0.02 : -0.03)
  const balance = (skill - w.pressure) / 500 - Math.max(0, 55 - m.duel!.field!.fitness) / 450
  const when = aim.timing < w.timing ? '时机过早' : '时机过晚'
  const notes = [!strong && '力度偏差', clean ? '时机合适' : when, read && '对手觉醒封线', !bends && '弧线偏移']
  const text = notes.filter(Boolean).map(note => ' · ' + note).join('')
  return { delta: delta + balance - (read ? 0.13 : 0), text }
}

export const awakening = {
  GK: ['极限扑救', 'shield'], DEF: ['铁壁封锁', 'shield'], MID: ['全域视野', 'vision'], FWD: ['禁区主宰', 'ice'],
} as const

function awakened(m: KeyMoment, base: KeyMomentOption, active: boolean) {
  if (!active) return base
  const field = m.duel?.field
  const [name, family] = field ? awakening[field.role] : ['觉醒', '']
  const bonus = family === actionFamily(base.id) ? 0.27 : 0.16
  return { ...base, labelZh: '觉醒 · ' + name + ' · ' + base.labelZh, successChance: base.successChance + bonus }
}

function bounded(n: number) {
  return Math.round(Math.min(0.98, Math.max(0.04, n)) * 100) / 100
}

export function manualChoice(m: KeyMoment, base: KeyMomentOption, id: string, charged: boolean, active = 0) {
  if (id === base.id) {
    const o = awakened(m, base, active > 0)
    return active ? { ...o, successChance: bounded(o.successChance) } : base
  }
  if (!m.duel || !id.startsWith(base.id + '@')) return
  const aim = parseTouch(id)
  if (!aim || (aim.awake && !charged) || (aim.advanced && !m.duel.field)) return
  return aimedResult(m, base, id, aim, active)
}

function precision(m: KeyMoment, base: KeyMomentOption, aim: Touch) {
  const target = touchTarget(m, base.id)
  const distance = Math.hypot(aim.x - target.x, (aim.y - target.y) * 0.62)
  const quality = distance <= target.radius ? 0.16 : distance <= target.radius * 2 ? 0 : -0.21
  const touch = quality > 0 ? '精准' : quality ? '偏离' : '擦边'
  return { quality, touch }
}

function directionLabel(m: KeyMoment, touch: string) {
  const role = m.duel?.field?.role
  if (role !== 'GK' && role !== 'DEF') return touch
  if (touch === '精准') return '精准选边'
  return touch === '擦边' ? '方向稍偏' : '方向偏离'
}

function glancing(m:KeyMoment,correct:boolean,gap:number,radius:number){
  if(!m.id.startsWith('km:defense:track:line:') || !m.id.includes(':edge:'))return false
  const miss=Math.abs(gap)-radius-3
  return correct && miss>0 && miss<=4
}

export function blockedForCorner(m:KeyMoment,id:string){
  if(!/^(commit|drop|kick:1:block)@/.test(id))return false
  const a=parseTouch(id)
  if(!a?.advanced || a.x===50)return false
  const w=controlWindow(m,'kick:1:block')
  return glancing(m,(w.run==='左')===(a.x<50),a.timing-w.timing,w.radius)
}

function defend(m: KeyMoment, o: KeyMomentOption, id: string, aim: Touch) {
  const w = controlWindow(m, o.id)
  const correct = (w.run === '左') === (aim.x < 50) && aim.x !== 50
  const gap = aim.timing - w.timing
  const timed = Math.abs(gap) <= w.radius + 3
  if(glancing(m,correct,gap,w.radius))return {...o,id,labelZh:o.labelZh+' · 脚尖挡出底线',successChance:1,ratingOnSuccess:.1}
  const choice = correct ? '精准选边' : '方向偏离'
  const when = timed ? '时机合适' : gap < 0 ? '出击过早' : '出击过晚'
  return { ...o, id, labelZh: choice + ' · ' + o.labelZh + ' · ' + when, successChance: correct && timed ? 1 : 0 }
}

function fieldResult(m: KeyMoment, base: KeyMomentOption, id: string, aim: Touch, quality: number) {
  const target = touchTarget(m,base.id)
  const aerial = m.kind === 'headerDuel'
  const correct = aerial ? (aim.x < 50) === (target.x < 50) : quality > 0
  const w = controlWindow(m,base.id)
  const contactTime=boxWindow(m,aim.power,w.timing,w.radius)
  const timely = !aerial || Math.abs(aim.timing - contactTime.timing) <= contactTime.margin
  const contact = !correct ? '方向偏离' : timely ? '精准触球' : '错过起跳窗口'
  return { ...base, id, labelZh: [contactTime.note,contact,base.labelZh].filter(Boolean).join(' · '), successChance:Number(correct && timely) }
}

function isGlove(m:KeyMoment,aim:Touch) {
  return m.id.includes(':glove:') && aim.curve===62
}

function fieldAction(m: KeyMoment, o: KeyMomentOption, id: string, aim: Touch, quality: number) {
  if (isGlove(m,aim)) return gloveResult(m,o,id,aim)
  if (o.id.endsWith(':jockey')) return jockeyResult(m,o,id)
  if (aim.curve!==50 && carriesBall(m,o.id)) return dribbleResult(m,o,id,aim)
  if (keeperOutlet(m,o.id)) return distribute(m,o,id,aim)
  if (clearanceAction(m,o.id)==='sideline') return sidelineResult(m,o,id,aim)
  if (clearanceAction(m,o.id) === 'long') return longClearance(o,id,aim.power)
  if (lanePass(m, o.id)) return readPass(m, o, id, aim)
  if (liveShot(m, o.id)) return shotResult(m, o, id, aim)
  if (timedDefense(m, o.id)) return defend(m, o, id, aim)
  if (fieldTouch(m,o.id)) return fieldResult(m, o, id, aim, quality)
}

function aimedResult(m: KeyMoment, base: KeyMomentOption, id: string, aim: Touch, active: number) {
  const { quality, touch } = precision(m, base, aim)
  const extra = aim.advanced ? execution(m, base.id, aim) : { delta: aim.awake ? 0.22 : 0, text: '' }
  const o = awakened(m, base, active > 0 || (aim.advanced && aim.awake))
  const action = aim.advanced && fieldAction(m,o,id,aim,quality)
  if (action) return action
  const prefix = !aim.advanced && aim.awake ? '觉醒 · ' : ''
  const grade = directionLabel(m, touch)
  const labelZh = prefix + grade + ' · ' + o.labelZh + extra.text
  const chance = bounded(o.successChance + quality + extra.delta)
  return { ...o, id, labelZh, successChance: chance }
}
