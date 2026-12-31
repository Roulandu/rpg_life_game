import {RehabAction} from '../matchday/RehabCard'
import {RotationDrill} from '../matchday/RotationDrill'
import {FinishedFixture} from './FinishedFixture'
import { MatchBrief } from './MatchBrief'
import { useEffect } from 'react'
import { STYLE_TRAINING_BONUS, TRAINING_LABELS } from '../../../domain'
import type { WorldState } from '../../../domain'
import { dueAppointment } from '../../../store'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { liveRole } from '../story/recent'
import { warmPitch } from '../matchday/pitchAssets'
import { Card } from '../../components/Card'

function RetiredCard() {
  const navigate = useNavigate()
  return (
    <Card className="mb-3 border-gold/30" data-dashboard-block="advance">
      <p className="text-sm font-medium text-gold">你已经挂靴</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted">
        球员生涯已经结束。你仍然可以查看档案、时间线与本赛季的最终数据。
      </p>
      <button type="button" className="btn-primary mt-3 w-full" onClick={() => navigate('/profile?museum')}>
        打开荣誉室与生涯纪录片
      </button>
      <button type="button" className="btn-secondary mt-3 w-full" onClick={() => navigate('/timeline')}>
        查看生涯时间线
      </button>
    </Card>
  )
}

function PendingMatchButton({
  resolvedMoments,
  totalMoments,
}: {
  resolvedMoments: number
  totalMoments: number
}) {
  const navigate = useNavigate()
  useEffect(warmPitch, [])
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[])
  return (
    <button
      type="button"
      className="btn-primary mb-4 w-full"
      data-dashboard-block="advance"
      onClick={() => navigate('/match')}
    >
      <Sparkles size={16} /> <span>继续比赛日 · 已完成 {resolvedMoments} 回合
        <small className="block text-xs">待踢 {totalMoments-resolvedMoments} 回合，临场险情会追加</small></span>
    </button>
  )
}

interface Props {
  world: WorldState
  eventCount: number
  pendingMatch: boolean
  resolvedMoments: number
  totalMoments: number
  busy: boolean
  daysToMatch: number | null
  onFastForward: () => void
  onAdvanceDay: () => void
  onPlan: () => void
}

interface Advice {
  action: 'plan' | 'play' | 'fast' | 'events'
  label: string
  reason: string
}

type DayContext = Pick<Props, 'world' | 'eventCount' | 'daysToMatch'>

export function dayAdvice({ world, eventCount, daysToMatch }: DayContext): Advice {
  const user = world.players[world.playerId]
  if (eventCount) return { action: 'events', label: '查看待办消息', reason: `有 ${eventCount} 件事等你回应。继续推进可能错过期限。` }
  if (world.week === world.totalWeeks && world.day === 7 && daysToMatch == null) {
    return { action: 'play', label: '查看赛季结算', reason: '最后一周已到尾声。结束今天，回顾你的赛季。' }
  }
  if (user.injury) return { action: 'plan', label: '查看恢复安排', reason: `还需休养 ${user.injury.daysLeft} 天。先确认训练负荷，再推进到复出。` }
  if (daysToMatch === 0) return { action: 'play', label: '推进至今日比赛', reason: '今天有比赛。推进后按实际选人结果进入比赛或查看战报。' }
  return trainingAdvice(world)
}

function trainingAdvice(world: WorldState): Advice {
  const p = world.players[world.playerId]
  if (p.fitness < 45 && world.weekPlan.training !== 'recovery') {
    return { action: 'plan', label: '调整恢复训练', reason: `体能只剩 ${Math.round(p.fitness)}，留出恢复时间，避免带着疲劳训练。` }
  }
  if (world.office?.pitch?.trial) return { action: 'fast', label: '继续我的生涯', reason: '沿用本周安排，遇到比赛、邀约和重要决定时停下。' }
  if (!world.lastMatch && world.week === 1 && world.day === 1 && world.createdAt === world.updatedAt) {
    const focus = TRAINING_LABELS[STYLE_TRAINING_BONUS[world.clubs[world.clubId].style]]
    return { action: 'plan', label: '安排本周训练', reason: `想争取上场机会？试试「${focus}」，适应球队打法。你也可以沿用默认安排。` }
  }
  const tip = world.weekPlan.training === 'recovery' ? '让身体缓过来，再提高训练负荷。' : '训练与比赛按计划进行。'
  return { action: 'fast', label: '推进到下一件事', reason: `本周训练为「${TRAINING_LABELS[world.weekPlan.training]}」。${tip}` }
}

function fixtureReminder(days: number | null) {
  if (days == null) return '暂无赛程'
  return days === 0 ? '今日比赛' : `距比赛 ${days} 天`
}

function Visit({ world }: { world: WorldState }) {
  const person = dueAppointment(world)
  if (!person) return null
  return (
    <Link className="mb-3 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-gold/10 px-3 py-2 text-sm text-gold"
      to={'/office?focus=' + encodeURIComponent('visit-' + person.id)}>
      <span>{person.nameZh} · 本周日截止</span><strong className="shrink-0">去赴约 →</strong>
    </Link>
  )
}

function DayAdvanceControls(props: Props) {
  const navigate = useNavigate()
  const { busy, daysToMatch, onPlan, onAdvanceDay, onFastForward } = props
  const { action, label, reason } = dayAdvice(props)
  const actions = { plan: onPlan, events: () => navigate('/inbox'), fast: onFastForward, play: onAdvanceDay }
  return (
    <section aria-label="教练建议" data-dashboard-block="advance" className="card mb-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title">教练建议</h2>
        <span className="text-xs text-muted">{fixtureReminder(daysToMatch)}</span>
      </div>
      {action==='fast' ? <MatchBrief world={props.world} reason={reason}/> :
        <p className="my-3 text-sm leading-relaxed">{reason}</p>}
      <Visit world={props.world} />
      <RotationDrill world={props.world}/>
      <button className="btn-primary w-full" disabled={busy} onClick={actions[action]}>
        {busy ? '正在推进…' : label} <ArrowRight size={16} />
      </button>
      {props.world.players[props.world.playerId].injury && <RehabAction world={props.world}/>}
      <div className="mt-1 flex flex-wrap justify-evenly gap-x-1">
        {action !== 'fast' && <button className="btn-ghost px-1 text-xs" disabled={busy} onClick={onFastForward}>推进到下一件事</button>}
        <button className="btn-ghost px-1 text-xs" disabled={busy} onClick={onAdvanceDay}>推进一天</button>
        {action !== 'plan' && <button className="btn-ghost px-1 text-xs" disabled={busy} onClick={onPlan}>安排本周</button>}
      </div>
    </section>
  )
}

export function AdvanceAction(props: Props) {
  if (props.world.retired) return <RetiredCard />
  if (props.pendingMatch || props.world.lastMatch?.status === 'live') {
    const game = props.world.lastMatch
    return <section aria-label="教练建议">
      {game && <div className="mb-2 flex justify-between text-sm font-bold">
        <span>{game.currentMinute}′ · {liveRole(game)} · 比赛中</span>
        <span>{game.homeGoals} – {game.awayGoals}</span>
      </div>}
      <PendingMatchButton resolvedMoments={props.resolvedMoments} totalMoments={props.totalMoments} />
    </section>
  }
  return <><FinishedFixture world={props.world}/><DayAdvanceControls {...props} /></>
}
