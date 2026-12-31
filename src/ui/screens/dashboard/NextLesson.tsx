import { RotationDrill } from '../matchday/RotationDrill'
import { ControlSwitch } from '../matchday/DuelModes'
import { selectionAdvice } from '../../../store'
import { positionGroup, plans } from '../../../domain'
import { Link } from 'react-router-dom'
import { awaitingDebut, moveById, overall, type WorldState } from '../../../domain'
import { careerOffers } from '../../../store'

export function nextLesson(w: WorldState) {
  const p = w.players[w.playerId]
  if (w.retired || w.pendingDayPlan || p.injury) return
  if (awaitingDebut(w)) {
    const move = moveById(p.moves?.[0]?.moveId ?? '')
    if (!move) return
    return ['/moves/' + move.id, '已学会' + move.nameZh + '。保持体能至少 45，推进到首秀，选择精彩时刻练习这招。']
  }
  return advice(w)
}

function advice(w: WorldState) {
  const p = w.players[w.playerId]
  const wages = w.finance.ledger.filter(e => e.type === 'wage' && e.amount > 0)
  if (wages.length === 1 && !p.history.length) return ['/finance', '首笔工资已入账。查看本周收入和固定开支。']
  const offer = !w.office?.transfers?.length && careerOffers(w)[0]
  if (offer) return ['/office?focus=contracts', w.clubs[offer.clubId].nameZh + '有意签你。先比较出场承诺，再看工资。']
  return progress(w)
}

function progress(w: WorldState) {
  const p = w.players[w.playerId]
  const blocked = p.moves?.find(m => {
    const next = moveById(m.moveId)?.levels[m.level]
    return next && m.progress >= 3 && overall(p) < next.minOverall
  })
  if (blocked) return ['/moves/' + blocked.moveId, '绝技进度已满。先提升综合能力，达到下一级门槛。']
  if (w.week === 1 && w.office?.growth?.last && !p.history.length) {
    return ['/profile', '首秀奖励已自动到账。分配经验，再推进到下周。']
  }
}

type LessonProps={world:WorldState;drillInAdvance?:boolean}
export function NextLesson({ world,drillInAdvance }: LessonProps) {
  const tip = nextLesson(world)
  const story = world.office?.pitch
  if (story?.trial && !world.retired && !world.pendingDayPlan) return <PitchAdvice world={world} drill={drillInAdvance?null:<RotationDrill world={world}/>} />
  return tip && <Link className="mb-3 block rounded-xl bg-teal/10 p-3 text-sm font-semibold text-accent" to={tip[0]}>
    {tip[1]} →
  </Link>
}

function PitchAdvice({ world: w,drill }: {world:WorldState;drill:React.ReactNode}) {
  const p = w.office!.pitch!
  const a = selectionAdvice(w)
  const peer = w.players[a.rivalId ?? '']
  const last = p.memories[0]
  const user = w.players[w.playerId]
  const gap = Math.max(0, -9 - a.score)
  return <section className="mb-3 rounded-xl border border-line bg-card p-3 text-sm">
    {p.route && p.club === w.clubId && <strong className="text-accent">{['GK', 'DEF'].includes(positionGroup(user.position)) ? { link: '约定 · 协防包夹', solo: '约定 · 抢先出击', safe: '约定 · 守住位置' }[p.route] : plans[p.route][2]} · {w.players[p.partner ?? '']?.nameZh}</strong>}
    {last && <p className="mb-2 leading-6">{last.response}</p>}
    {user.injury ? <p>还需恢复 {user.injury.daysLeft} 天。加练延期，可以先看录像。</p> :
      <p className="text-xs leading-5 text-muted">{peer && '同位置竞争 · ' + peer.nameZh + '。'}
        {gap > 0 ? '距竞争首发还差 ' + gap.toFixed(1) + ' 分。' : '已进入首发竞争区间。'}
        {user.fitness < 45 ? '先恢复体能。' : '提升锐度和球队风格契合度。'}下次比赛开球前重新评估。</p>}
    {drill}
    <Link to="/game?plan=1" className="inline-flex min-h-11 items-center font-bold text-accent">调整训练与恢复 →</Link>
    <ControlSwitch />
  </section>
}
