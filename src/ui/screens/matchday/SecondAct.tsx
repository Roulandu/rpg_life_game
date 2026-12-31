import {baitSide} from '../../../domain'
import type { KeyMoment, MatchMemory, WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

function previous(m: MatchMemory) {
  if (m.kept === undefined) return m.success ? '上次处理成功' : '上次没打成'
  if (!m.kept) return '上次临时换了打法'
  return m.success ? '守约，打成了' : '守约，没打成'
}

function call(m: KeyMoment, name?: string) {
  if(baitSide(m))return '他在引你扑向上次那边。看第二步！'
  if(m.id.includes(':screen'))return '上场那条传球线已经有人盯了。'
  return callPlan(m,name)
}

function callPlan(m:KeyMoment,name?:string) {
  const defending = ['GK','DEF'].includes(m.duel?.field?.role ?? '')
  if (m.plan === 'link' && name) return name + (defending ? '喊你一起关门。' : '又举起了手。')
  if (m.pressureRead) return '他们派了两个人盯你。'
  if (m.plan === 'safe') return defending ? '先稳住位置。' : '看一眼身后的接应。'
  return defending ? '这次由你先上。' : '这次你来破局。'
}

function recall(w:WorldState) {
  const last = w.office?.pitch?.memories.find(m=>m.club===w.clubId && m.minute>0)
  if (!last || last.match===w.lastMatch?.fixtureId || last.success===undefined) return
  return last
}

export function SecondAct({ moment }: {moment:KeyMoment}) {
  const w = useGameStore(s=>s.world)
  const p = w?.office?.pitch
  if (!w || !p || p.club !== w.clubId || !moment.plan || moment.sequence?.length) return null
  const last = recall(w)
  if (!last) return null
  const mate = w.players[p.partner ?? '']
  return <p aria-label="上场约定" className="mb-1 border-l-4 border-lime-400 bg-slate-900 px-2 py-2 text-xs font-bold leading-5 text-white">
    <span className="text-lime-300">上次 {last.minute}′　{previous(last)}。</span>{call(moment,mate?.nameZh)}
  </p>
}
