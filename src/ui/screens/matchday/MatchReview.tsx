import {RehabCard} from './RehabCard'
import {ChanceBreakdown} from './ChanceBreakdown'
import { DefenseLedger } from './DefenseLedger'
import { HighlightReel } from './HighlightReel'
import { NextPlay } from './NextPlay'
import { ComicFrame } from '../ComicFrame'
import { Spotlight } from './Spotlight'
import { matchImpact, stadiumCaption, userEntryMinuteOf } from '../../../domain'
import type { Club, MatchReport, WorldState } from '../../../domain'
import { WorldCupResult } from '../../components/WorldCup'
import { GoalReplay } from './GoalReplay'
import { MatchStatsPanel } from './MatchStatsPanel'
import { MatchTimeline } from './MatchTimeline'
import { MediaReactionCard } from './MediaReactionCard'
import { MomentList } from './MomentList'
import { MatchNickname } from '../profile/Nicknames'
import { CelebrationReview } from './Celebration'
import { Armband } from './Armband'
import { MatchBallAward } from './MatchBall'
import { ShirtExchange } from './ShirtExchange'
import { ScoreCard } from './ScoreCard'
import { UserPerformanceCard } from './UserPerformanceCard'
import { momentumOf, successCountOf } from './matchdayUtils'

export function MatchReview({ world, club, match }: { world: WorldState; club: Club; match: MatchReport }) {
  if (match.status !== 'final') return null
  const moments = match.keyMoments ?? []
  const momentum = momentumOf(moments)
  const successCount = successCountOf(moments)
  const stadium = match.fixtureId.startsWith('national:world:') ? '世界大赛 · 中立场'
    : stadiumCaption(world, match.homeId, club.stadium)

  return (
    <>
      <div className="final-cover">
        <ScoreCard match={match} clubId={club.id} stadium={stadium} liveMinute={null} />
        <RehabCard world={world} match={match}/>
        <Interview world={world} match={match} />
        <DefenseLedger moments={moments}/>
        <HighlightReel key={match.fixtureId} match={match}/>
      </div>
      <AfterMatch world={world} match={match}/>
      <Spotlight world={world} match={match} />
      <GrowthReceipt world={world} match={match} />
      <TurningPoint world={world} match={match} />
      <UserPerformanceCard match={match} moments={moments} momentum={momentum} />
      <p className="mb-4 border-l-2 border-accent pl-3 text-sm leading-relaxed">{nextFocus(world, match)}</p>
      <GoalReplay key={match.fixtureId} match={match} />
      {match.mediaReaction ? <MediaReactionCard text={match.mediaReaction} /> : null}
      <WorldCupResult world={world} fixture={match.fixtureId} />
      <CelebrationReview world={world} match={match} />
      <MatchNickname world={world} match={match} />
      <Armband world={world} match={match} />
      <MatchBallAward world={world} match={match} />
      <ShirtExchange world={world} match={match} />
      {match.stats ? (
        <details className="mb-2 border-t border-line">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">数据统计</summary>
          <MatchStatsPanel homeName={match.homeName} awayName={match.awayName} stats={match.stats} />
        </details>
      ) : null}
      {moments.length > 0 ? (
        <details className="mb-2 border-t border-line">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">
            关键回合回顾<span className="chip ml-2">{successCount}/{moments.length} 成功</span>
          </summary>
          <MomentList moments={moments} />
        </details>
      ) : null}
      <details className="mb-4 border-t border-line">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">文字直播</summary>
        <MatchTimeline events={match.events} />
      </details>
    </>
  )
}

function isLeagueDebut(world: WorldState, match: MatchReport) {
  const user = world.players[world.playerId]
  return world.season === match.season && world.fixtures[match.fixtureId]?.competitionId.startsWith('league:')
    && user.seasonStats.appearances === 1 && !user.history.some(row => row.appearances > 0)
}

function TurningPoint({ world, match }: { world: WorldState; match: MatchReport }) {
  if (!match.userPlayed) return null
  const impact = matchImpact(match)
  const debut = isLeagueDebut(world, match)
  if (!impact && !debut) return null
  const entry = match.userStarted ? '首发' : `${userEntryMinuteOf(match)}′ 替补`
  return (
    <section aria-label="本场转折" className="mb-4 rounded-xl border border-accent/30 bg-accent/10 p-4">
      <p className="text-xs font-bold text-accent">{debut ? '联赛首秀' : '本场转折'} · {entry}</p>
      {impact ? (
        <p className="mt-1 flex flex-wrap items-center justify-between gap-1 text-lg font-bold">
          <span>{impact.minute}′ {impact.kind === 'assist' ? '助攻' : '进球'} · {impact.label}</span>
          <strong className="font-mono tabular-nums">{impact.score}</strong>
        </p>
      ) : <p className="mt-1 text-sm">你的第一场联赛，踢了 {match.userMinutes} 分钟。</p>}
    </section>
  )
}

export function nextFocus(world: WorldState, match: MatchReport) {
  if (world.retired) return '球员生涯已经结束。去荣誉室回看你走过的路。'
  const user = world.players[world.playerId]
  if (user.injury) return `目前伤停 ${user.injury.daysLeft} 天。回到今天，调整本周的恢复安排。`
  if (!match.userPlayed) return '这场没有出场。去成长查看教练评估，再为下一次机会安排训练。'
  if (!match.userStarted) return `替补出场 ${match.userMinutes} 分钟。回顾关键回合，再去成长查看同位置竞争。`
  return user.fitness < 45 ? '首发后体能偏低，建议先安排恢复。' : '这场你首发登场。去成长查看可用经验，为下一场补强。'
}

function GrowthReceipt({ world, match }: { world: WorldState; match: MatchReport }) {
  const g = world.office?.growth
  const result = g?.last
  if (!g || result?.fixture !== match.fixtureId || !match.userPlayed) return null
  const key = definingMoment(match)
  return <section aria-label="本场成长" className="card mb-3 space-y-2 p-4 text-sm">
    <h2 className="text-base font-bold">本场成长 · +{result.exp} 经验</h2>
    <p>{result.role} · 位置评分贡献 +{result.bonus.toFixed(1)} · 综合能力 {result.before} → {result.after}</p>
    <ChanceBreakdown match={match} role={result.role}/>
    {key && <p>{key.minute}′ {key.outcome?.textZh}</p>}
    {result.changes.map(line => <p key={line}>{line}</p>)}
    <p className="font-semibold text-teal">{result.starred ? '实战高光 +1 · ' : ''}后天觉醒 {g.stars} / 3</p>
    <p>{nextStar(g.stars, result.starred, match.userRating)}</p>
  </section>
}

function nextStar(stars: number, earned: boolean, rating?: number | null) {
  if (stars >= 3) return '下一步 · 选择已学招式作为特训目标，在关键时刻试试进化路线。'
  if (earned) return '再拿 ' + (3 - stars) + ' 次实战高光，就能解锁后天觉醒。'
  if ((rating ?? 0) >= 7.5) return '评分已经达标，下一场再争取一次位置贡献。'
  return '下一步 · 争取位置贡献并拿到 7.5 分。'
}

function definingMoment(match: MatchReport) {
  return match.keyMoments?.find(m => m.outcome?.goal || m.outcome?.assist) ??
    match.keyMoments?.find(m => m.outcome?.success)
}

function Interview({ world, match }: { world: WorldState; match: MatchReport }) {
  const story = world.office?.pitch?.memories.find(m => m.match === match.fixtureId && m.season === match.season)
  if (!story) return null
  return <section className="panel-ink mb-3 flex min-h-44 flex-col justify-end rounded-2xl p-4">
    <ComicFrame scene={match.userPlayed ? 'interview' : 'bench'} focus="xMidYMin" />
    <span className="comic-kicker">{match.userPlayed ? '终场哨后' : '替补席'}　/　{match.homeGoals} – {match.awayGoals}</span>
    <p className="mt-2 max-w-[82%] whitespace-pre-line text-sm font-bold leading-6">{story.response}</p>
  </section>
}

function AfterMatch({world,match}:{world:WorldState;match:MatchReport}) {
  const story=world.office?.pitch?.memories.find(m=>m.match===match.fixtureId && m.season===match.season)
  return story && <NextPlay world={world} memory={story}/>
}
