import { stadiumCaption } from '../../../domain'
import type { Club, MatchReport, WorldState } from '../../../domain'
import { WorldCupResult } from '../../components/WorldCup'
import { SectionTitle } from '../../components/Card'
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
      <ScoreCard match={match} clubId={club.id} stadium={stadium} liveMinute={null} />
      <WorldCupResult world={world} fixture={match.fixtureId} />
      <CelebrationReview world={world} match={match} />
      <MatchNickname world={world} match={match} />
      <Armband world={world} match={match} />
      <UserPerformanceCard match={match} moments={moments} momentum={momentum} />
      <p className="mb-4 border-l-2 border-accent pl-3 text-sm leading-relaxed">{nextFocus(world, match)}</p>
      <MatchBallAward world={world} match={match} />
      <ShirtExchange world={world} match={match} />
      {match.stats ? (
        <section className="mb-4">
          <SectionTitle>数据统计</SectionTitle>
          <MatchStatsPanel homeName={match.homeName} awayName={match.awayName} stats={match.stats} />
        </section>
      ) : null}
      {match.mediaReaction ? <MediaReactionCard text={match.mediaReaction} /> : null}
      {moments.length > 0 ? (
        <section className="mb-4">
          <SectionTitle
            right={
              <span className="chip">
                {successCount}/{moments.length} 成功
              </span>
            }
          >
            关键回合回顾
          </SectionTitle>
          <MomentList moments={moments} />
        </section>
      ) : null}
      <section className="mb-4">
        <SectionTitle>文字直播</SectionTitle>
        <MatchTimeline events={match.events} />
      </section>
    </>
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
