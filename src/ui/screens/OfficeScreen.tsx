import { ActionLinks } from '../components/ActionLinks'
import { FoundationCard } from '../components/FoundationCard'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, BriefcaseBusiness, CarFront, Users } from 'lucide-react'
import { renewalBlocked, activityTerms, upcomingStories, CAR_COST, CAR_UPKEEP, STYLE_LABELS, STYLE_TRAINING_BONUS, TRAINING_LABELS, windowEnd } from '../../domain'
import type { WorldState } from '../../domain'
import { formatDayLabel, formatMoney } from '../../lib'
import { careerOffers, selectionAdvice, useGameStore } from '../../store'
import { Card, SectionTitle } from '../components/Card'
import { SponsorCard } from '../components/SponsorCard'
import { LoanOption, LoanTerms } from '../components/LoanTerms'
import { AgentAdvice } from '../components/AgentAdvice'
import { PlayingTime, PromiseTerms } from '../components/PlayingTime'
import { ContractOwner, TransferHistory } from '../components/TransferLog'
import { ContractTerms } from '../components/ContractTerms'
import { OfferFit } from '../components/OfferFit'
import { InternationalOffers, TournamentRecord } from '../components/InternationalOffice'
import { FameCard } from '../components/FameCard'
import { ContactRow, MediaFeed, StoryPanel } from '../components/StoryPanel'
import { WorldTables } from '../components/WorldTables'
import { NationalRecord } from '../components/NationalRecord'
import { PageHeader } from '../components/PageHeader'

type Props = { world: WorldState }
const actionClass = 'btn-secondary min-h-11 px-3 text-xs'

export function CompetitionCard({ world }: Props) {
  const info = selectionAdvice(world)
  const user = world.players[world.playerId]
  const club = world.clubs[world.clubId]
  const rival = world.players[info.rivalId ?? '']
  const focus = TRAINING_LABELS[STYLE_TRAINING_BONUS[club.style]]
  return (
    <Card className="mb-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">教练评估</h2>
        <span className="chip text-accent">{info.role}</span>
      </div>
      <p className="mt-2 text-xs text-muted">
        {STYLE_LABELS[club.style]} · 信任 {Math.round(info.trust)} · 状态 {Math.round(user.form)} · 体能 {Math.round(user.fitness)}
      </p>
      <p className="mt-2 text-xs leading-relaxed">
        {rival && '同位置竞争者为' + rival.nameZh + '。'}
        {user.injury ? '先完成康复，再恢复训练。' : user.fitness < 45 ? '体能不足，建议安排恢复训练。' :
          '训练建议优先选择「' + focus + '」，提升战术适配度。'}
      </p>
    </Card>
  )
}

function windowLabel(world: WorldState) {
  const end = windowEnd(world.week)
  if (!end) return '常规转会窗 · 第 1–4 周、19–22 周开放'
  const remaining = (end - world.week) * 7 + 7 - world.day
  const title = end === 4 ? '夏季转会窗' : '冬季转会窗'
  return title + (remaining ? ' · 距关闭 ' + remaining + ' 天' : ' · 今日关窗')
}

function CurrentContract({ world }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const player = world.players[world.playerId]
  const deal = player.contract
  const end = windowEnd(world.week)
  const loan = world.office?.loan
  const pre = world.office?.precontract
  return (
      <Card className="mb-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <BriefcaseBusiness size={16} />{world.clubs[world.clubId].nameZh}
        </h2>
        <p className="mt-2 text-xs text-muted">周薪 {formatMoney(deal.wageWeekly)} · 合同至 {deal.endSeason} 赛季</p>
        <ContractOwner world={world} />
        <ContractTerms terms={deal} />
        <PlayingTime world={world} />
        {world.office?.promise && <p className="mt-1 text-xs">球队定位 · {world.office.promise}</p>}
        <LoanTerms world={world} />
        <p className="mt-3 text-sm text-accent">
          {windowLabel(world)}
        </p>
        {loan && end > 0 && <button className={actionClass} onClick={() => void act({ type: 'recall' })}>提前回归</button>}
        {pre && <p className="mt-2 text-xs">下赛季免签加盟{world.clubs[pre.clubId].nameZh} · 周薪 {formatMoney(pre.wage)}</p>}
        {!loan && !pre && deal.endSeason <= world.season && (
          renewalBlocked(world) ? <p className="text-xs text-teal">出场 3 次后可续约</p> :
            <button className={actionClass} onClick={() => void act({ type: 'renew' })}>续约两年 · 加薪 12%</button>
        )}
      </Card>
  )
}

function Offers({ world }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const offers = careerOffers(world)
  const end = windowEnd(world.week)
  return (
    <section>
      <SectionTitle>转会与合同</SectionTitle>
      <CurrentContract world={world} />
      <TransferHistory world={world} />
      {!end && offers.length > 0 && (
        <p className="mb-3 text-xs leading-relaxed">到期预签 · 现在签约，踢完本季再报到。签约后不能续约或在下个夏窗再次转会。不选择则原队自动续约。</p>
      )}
      {offers.map(offer => (
        <Card key={offer.id} className="mb-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{world.clubs[offer.clubId].nameZh}</h3>
            <span className="chip">{!end ? '到期免签' : offer.loan ? '租借至季末' : '正式转会'}</span>
          </div>
          <OfferFit fit={offer.fit} world={world} expiresWeek={offer.expiresWeek} />
          <PromiseTerms role={offer.promise} />
          {offer.loan ? <LoanOption world={world} /> : <ContractTerms terms={offer} />}
          <p className="my-2 text-xs leading-relaxed text-muted">
            {offer.promise} · 周薪 {formatMoney(offer.wage)}
            {!offer.loan && <><br />转会费 {formatMoney(offer.fee)}</>}
          </p>
          <AgentAdvice agent={offer.agent} />
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary min-h-11 px-3 text-xs" onClick={() => void act({ type: 'accept', id: offer.id })}>接受报价</button>
            {!offer.loan && offer.rounds < 2 && !offer.canNegotiate &&
              <span className="self-center text-xs text-muted">预算不足以继续加薪</span>}
            {offer.canNegotiate && (
              <button className={actionClass} onClick={() => void act({ type: 'negotiate', id: offer.id })}>
                {offer.rounds ? '再谈 · 可能撤回' : '协商周薪'}
              </button>
            )}
            <button className={actionClass} onClick={() => void act({ type: 'decline', id: offer.id })}>拒绝</button>
          </div>
        </Card>
      ))}
      <Market world={world} />
    </section>
  )
}

function Market({ world }: Props) {
  const market = world.office?.market
  if (!market?.length) return null
  return (
    <details className="mb-3 text-xs">
      <summary className="min-h-11 cursor-pointer py-3 font-semibold">本季转会动态 · {market.length} 条</summary>
      {market.map((text, i) => <p key={i} className="mb-2">{text}</p>)}
    </details>
  )
}

function Commercial({ world }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const car = world.office?.carValue ?? 0
  return (
    <section>
      <SectionTitle>商业与生活</SectionTitle>
      <SponsorCard world={world} />
      <Card className="mb-3 space-y-2 text-xs">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><CarFront size={16} />代步车</h3>
        <p className="text-muted">每周养护 {formatMoney(CAR_UPKEEP)}，折旧 0.6%。</p>
        <button className={actionClass} disabled={!car && world.finance.balance < CAR_COST}
          onClick={() => void act({ type: car ? 'sellCar' : 'buyCar' })}>
          {car ? '出售 · ' + formatMoney(car) : '购入 · ' + formatMoney(CAR_COST)}
        </button>
      </Card>
    </section>
  )
}

function Upcoming({ world }: Props) {
  return upcomingStories(world).map(item => <Card key={item.line} className="mb-2 text-xs">
    {item.label} · {item.remaining ? '最快 ' + item.remaining + ' 天后' : '等待空闲日'} · 留意收件箱
  </Card>)
}

function People({ world }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const used = world.office?.socialWeek === world.season + ':' + world.week
  const p = world.players[world.playerId]
  const pressLocked = used || p.fitness < 10 || Boolean(world.office?.statement)
  return (
    <section>
      <SectionTitle>人际关系与采访</SectionTitle>
      <Upcoming world={world} />
      <Card className="space-y-3 text-xs">
        <p className="flex items-center gap-2 text-muted"><Users size={16} />每周一项 · 谈心、听建议或采访需至少 10 体能，消耗 3 点{used && ' · 本周已用'}</p>
        <p className="text-muted">{world.office?.statement ? '赛前表态已记录，等待下一场俱乐部比赛。' : '赛前采访将在下一场俱乐部比赛后收到回应。谈心约在下周，听建议可以缓解紧张。每四周整理一次回忆。'}</p>
        <div className="flex flex-wrap gap-2">
          <button className={actionClass} disabled={pressLocked} onClick={() => void act({ type: 'interview', id: 'humble' })}>谦逊 · 感谢队友，增进信任</button>
          <button className={actionClass} disabled={pressLocked} onClick={() => void act({ type: 'interview', id: 'bold' })}>自信 · 争取主力，接受首发考验</button>
          <button className={actionClass} disabled={pressLocked} onClick={() => void act({ type: 'interview', id: 'provocative' })}>争议 · 放话决定比赛，失手会失去赞助兴趣</button>
        </div>
        <div className="grid gap-2">
          <button className={actionClass} disabled={Boolean(activityTerms(world, false).reason)}
            onClick={() => void act({ type: 'charity' })}>社区公益 · £150 · 体能 −4 · 增加球迷</button>
          <button className={actionClass} disabled={Boolean(activityTerms(world, true).reason)}
            onClick={() => void act({ type: 'camp' })}>专项训练营 · £300 · 体能 −12 · 增加经验</button>
        </div>
        {Object.values(world.relationships).filter(r => !['media', 'fan'].includes(r.role)).map(r => (
          <ContactRow key={r.id} person={r} world={world} used={used} />
        ))}
        {world.office?.memories.slice(0, 5).map(m => (
          <p className="text-muted" key={m.season + ':' + m.week}>{m.season} · 第 {m.week} 周　{m.text}</p>
        ))}
      </Card>
    </section>
  )
}

export function OfficeScreen() {
  const world = useGameStore(s => s.world)
  const busy = useGameStore(s => s.busy)
  const navigate = useNavigate()
  if (!world) return null
  const locked = Boolean(world.pendingDayPlan || world.lastMatch?.status === 'live' || world.retired)
  return (
    <div className="page-pad mx-auto max-w-[960px] pb-6">
      <button className="btn-ghost mb-2 min-h-11" onClick={() => navigate('/more')}><ArrowLeft size={16} /> 更多</button>
      <PageHeader title="职业中心" eyebrow={formatDayLabel(world.season, world.week, world.day)} />
      {locked && <p className="mb-3 text-sm text-warn">{world.retired ? '已退役' : '比赛结束后可以处理场外事务。'}</p>}
      {busy && <p role="status" className="mb-3 text-sm text-teal">正在保存职业进度…</p>}
      <ActionLinks items={{ 转会谈判: '/office?focus=contracts', 国家队赛事: '/office?focus=national',
        商业活动: '/office?focus=business', 约见与采访: '/office?focus=people' }} />
      <FoundationCard world={world} busy={busy} />
      <fieldset disabled={locked || busy} className="grid min-w-0 gap-3 lg:grid-cols-2">
        <div className="min-w-0"><CompetitionCard world={world} />
          <div data-focus="contracts" tabIndex={-1}><Offers world={world} /></div>
          <InternationalOffers world={world} />

          <div data-focus="national" tabIndex={-1}><NationalRecord world={world} /></div>
          <TournamentRecord world={world} />

          <div data-focus="rank" tabIndex={-1}><WorldTables world={world} /></div>
        </div>
        <div className="min-w-0"><FameCard world={world} />
          <div data-focus="business" tabIndex={-1}><Commercial world={world} /></div>
          <StoryPanel world={world} />
          <MediaFeed world={world} />
          <div data-focus="people" tabIndex={-1}><People world={world} /></div>
        </div>
      </fieldset>
    </div>
  )
}
