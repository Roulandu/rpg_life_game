import {commitment} from './keeperScout'
import { techniqueMiss, strikeStyle } from './strikeStyle'
import type { KeyMoment, KeyMomentOption } from './matchTypes'
import { createRng } from '../lib'

type Aim = { x: number; y: number; power: number; timing: number; awake: boolean; curve?:number }

export function keeperPose(m: KeyMoment, beat: number,fake=50) {
  const rng = createRng(m.minute, m.id, 'keeper')
  const read=commitment(m,beat,fake)
  const direction = read?.direction??(rng.chance(.5) ? -1 : 1)
  const wait = 31 + rng.int(0, 12)
  const t = read?.t??Math.min(1, Math.max(0, (beat - wait) / 33))
  const x = 50 + direction * t * 11
  const side = direction < 0 ? '左' : '右'
  const hint = t > .6 ? '扑向' + side + '侧' : t ? '偏' + side : '居中'
  const advance=Math.min(1,Math.max(0,(beat-wait+5)/56))
  return { direction, x, t, hint, side, advance }
}

export function liveShot(m: KeyMoment, id: string) {
  if (!m.id.startsWith('km:read:')) return false
  return /:(shoot|rebound|masterShot|panenka|lob)$/.test(id) || (m.id.includes(':craft:') && !!strikeStyle(m,id))
}

export function outsideFrame(aim: { x: number; y: number }) {
  return aim.x < 36 || aim.x > 64 || aim.y < 8 || aim.y > 25
}

export function overBar(m:KeyMoment,id:string,a:Pick<Aim,'power'|'timing'>) {
  if (!m.id.includes(':readback:')) return a.power>96
  const key=id.split('@')[0]
  if (key.endsWith(':lob')) {
    const advance=keeperPose(m,a.timing).advance
    return advance>=.4 && advance<=.87 && a.power>63+advance*4
  }
  const max=strikeStyle(m,key)?.max ?? (key.endsWith(':panenka')?68:96)
  return a.power>max
}

function chipMiss(t:number){
  return t>0?'门将重心已偏，仍能伸手拦住中路':'门将还没动，站着接住了挑射'
}

function decision(m: KeyMoment, chip: boolean, a: Aim): [boolean, string] {
  const g = keeperPose(m, a.timing,a.curve)
  if (outsideFrame(a)) return [false, '偏出门框']
  const power = chip ? [36, 68] : [52, 96]
  if (a.power < power[0]) return [false, '力度不足，门将抱住了球']
  if (a.power > power[1]) return [false, '力度过大，球飞过横梁']
  if (chip && Math.abs(a.x - 50) > 5) return [false, '挑射偏离中路，被门将截住']
  if (chip && g.t < .62) return [false, chipMiss(g.t)]
  if (chip) return [true, '骗过门将，轻挑中路']
  return drive(m, a, g)
}

function drive(m: KeyMoment, a: Aim, g: ReturnType<typeof keeperPose>): [boolean, string] {
  if (g.t === 0 && a.power < 86) return [false, '门将重心未动，横扑封住了推射']
  const reach = 6 + ((m.duel?.field?.keeper ?? 55) - (m.duel?.ice ?? 55)) / 16
  const radius = Math.max(4, reach - (a.awake ? 2 : 0) - (a.power > 86 ? 1 : 0))
  if (Math.abs(a.x - g.x) <= radius) return [false, '门将' + g.hint + '，扑到了这脚球']
  return [true, '打进' + finishArea(a.x)]
}

function finishArea(x: number) {
  return x < 46 ? '左角' : x > 54 ? '右角' : '中路'
}

function lob(m:KeyMoment, a:Aim):[boolean,string] {
  const {advance}=keeperPose(m,a.timing)
  if (outsideFrame(a)) return [false,'偏出门框']
  if (advance<.4) return [false,'门将没出来，退一步就摘到了']
  if (advance>.87) return [false,'门将扑到脚下，来不及挑起']
  if (a.power<44+advance*12 || a.y>17) return [false,'没挑过门将的手套']
  if (a.power>63+advance*4) return [false,'弧线过高，越过横梁']
  return [true,'越过出击的门将，下坠入网']
}

function strike(m:KeyMoment, o:KeyMomentOption, a:Aim) {
  return o.id.endsWith(':lob') ? lob(m,a) : decision(m,o.id.endsWith(':panenka'),a)
}

export function reboundGuard(m:KeyMoment,id:string) {
  if(!id.split('@')[0].endsWith(':rebound'))return 0
  return m.id.includes(':reboundL:')?-1:m.id.includes(':reboundR:')?1:0
}

export function coveredFinish(m:KeyMoment,id:string,a:Aim) {
  const side=reboundGuard(m,id)
  return side!==0 && a.timing>=55 && (a.x-50)*side>=4 && !outsideFrame(a)
}

export function shotResult(m: KeyMoment, o: KeyMomentOption, id: string, aim: Aim) {
  const style = m.id.includes(':craft:') && strikeStyle(m,o.id)
  const error = style && techniqueMiss(style,aim)
  if(!error && coveredFinish(m,id,aim))return {...o,id,labelZh:o.labelZh+' · 中卫回追封堵',successChance:0}
  const [scored, line] = error ? [false,error] : strike(m,o,aim)
  const trick=commitment(m,aim.timing,aim.curve??50)?.fooled
  const labelZh = o.labelZh + (trick?' · 假射变线 · ':' · ') + line
  return { ...o, id, labelZh, successChance: scored ? 1 : 0 }
}

export function saveScene(m: KeyMoment) {
  if (m.id.startsWith('km:defense:cross:')) return 'cross'
  if (m.id.startsWith('km:defense:rush:')) return 'rush'
  return 'close'
}
