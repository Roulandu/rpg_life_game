import {RetryDefense} from './RetryDefense'
import type { KeyMoment, MatchReport } from '../../../domain'
import { defenseCredit,aimedOption, sequenceView } from '../../../domain'
import type { LivePlayback } from '../../../store'
import { ScoreBridge } from './ScoreBridge'
import { CutIn } from './CutIn'
import './night.css'
import { Modal } from '../../components/Modal'
import { Celebration } from './Celebration'
import { KeyMomentCard } from './KeyMomentCard'
import { DuelReplay } from './DuelReplay'
import { Rehearse } from './Rehearse'
import { NetCam } from './NetCam'
import { MomentScore } from './MomentScore'
import { MomentumChips } from './MomentumChips'
import { momentDelta } from './matchdayUtils'

function percent(value: number): string {
  return `${Math.round(value * 100)}%`
}

function DefensePoints({moment}:{moment:KeyMoment}) {
  const first=defenseCredit(moment)
  if(!first?.delta || !moment.outcome)return null
  const format=(v:number)=>(v>=0?'+':'')+v.toFixed(1)
  const last=first.outlet===undefined?'后续处理':'出球'
  return <p className="mt-2 text-xs font-bold text-muted">
    防守 {format(first.delta)}　{last} {format(moment.outcome.ratingDelta)}　·　位置贡献另计
  </p>
}

function ResultBody({
  fixture,
  moment,
  onContinue,
}: {
  fixture: string
  moment: KeyMoment
  onContinue: () => void
}) {
  const outcome = moment.outcome!
  const last = sequenceView(moment)?.last
  const option = last?.option ?? aimedOption(moment, outcome.optionId) ?? moment.options.find((item) => item.id === outcome.optionId) ?? moment.options[0]!
  return (
    <div>
      <p className="text-base font-semibold leading-relaxed text-text">{outcome.textZh}</p>
      <div aria-label="本回合影响" className="mt-3 flex flex-wrap gap-2">
        <MomentumChips momentum={momentDelta(moment)} />
      </div>
      <DefensePoints moment={moment}/>
      <div role="group" aria-label={outcome.goal?'进球庆祝与继续':'回合操作'} data-flow={outcome.goal?'inline':'dock'} className="result-actions">
      {outcome.goal && <Celebration fixture={fixture} minute={moment.minute} />}
      <button type="button" className="btn-primary mt-2 w-full justify-center" onClick={onContinue}>
        继续比赛
      </button>
      </div>
      <details className="mt-1 text-xs text-muted">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold">判定详情</summary>
        <p>{option.labelZh} · 成功率 {percent(option.successChance)}</p>
        <p className="mt-1 leading-relaxed">
          掷骰 {percent(last?.roll ?? moment.roll)} · 阈值 {percent(option.successChance)} ·{' '}
          {outcome.success ? '成功' : '失败'}
        </p>
      </details>
      <Rehearse key={moment.id} moment={moment}/>
    </div>
  )
}

export function KeyMomentModal({
  match,
  playback,
  acting,
  onChoose,
  onSkip,
  onContinue,
}: {
  match: MatchReport
  playback: LivePlayback
  acting: boolean
  onChoose: (momentId: string, optionId: string) => void
  onSkip: () => void
  onContinue: () => void
}) {
  const moments = match.keyMoments ?? []
  if (playback.phase === 'awaiting') {
    const moment = moments.find((item) => !item.outcome)
    if (!moment) return null
    return (
      <Modal
        open
        dismissible={false}
        title={`第 ${moment.minute} 分钟 · 关键时刻`}
        onClose={() => undefined}
      >
        <MomentScore match={match} minute={moment.minute} />
        <ScoreBridge key={moment.id} match={match} until={moment.minute} />
        <KeyMomentCard key={moment.id} active={moment} acting={acting} onChoose={onChoose} onSkip={onSkip} />
      </Modal>
    )
  }
  if (playback.phase === 'result') {
    const moment = moments.find((item) => item.id === playback.resultMomentId)
    if (!moment?.outcome) return null
    return (
      <Modal
        open
        dismissible={false}
        title="回合结果"
        description={`第 ${moment.minute} 分钟 · ${moment.titleZh}`}
        onClose={() => undefined}
      >
        <MomentScore match={match} minute={moment.minute} />
        <CutIn moment={moment} match={match} />
        {!moment.outcome.goal && <DuelReplay moment={moment} />}
        {(moment.outcome.goal || moment.outcome.assist) && (
          <NetCam key={moment.id} shot={moment.outcome.goal ? moment.outcome.optionId : undefined} home={match.goals.some(g => g.minute === moment.minute && g.side === 'home' && (g.isUser || g.isUserAssist))} />
        )}
        <RetryDefense key={moment.id} moment={moment}/>
        <ResultBody fixture={match.fixtureId} moment={moment} onContinue={onContinue} />
        {moment.outcome.goal && <DuelReplay moment={moment} />}
      </Modal>
    )
  }
  return null
}
