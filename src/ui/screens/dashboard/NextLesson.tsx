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

export function NextLesson({ world }: { world: WorldState }) {
  const tip = nextLesson(world)
  return tip && <Link className="mb-3 block rounded-xl bg-teal/10 p-3 text-sm font-semibold text-accent" to={tip[0]}>
    {tip[1]} →
  </Link>
}
