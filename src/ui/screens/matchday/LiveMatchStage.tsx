import { ScoreBridge } from './ScoreBridge'
import { ClosingStory } from './ClosingStory'
import { stadiumCaption } from '../../../domain'
import type { Club, MatchReport, WorldState } from '../../../domain'
import { SectionTitle } from '../../components/Card'
import type { LivePlayback, LiveSpeed } from '../../../store'
import { FinalRoundBoard } from './FinalRoundBoard'
import { LiveControls } from './LiveControls'
import { LiveFeed } from './LiveFeed'
import { MatchStatsPanel } from './MatchStatsPanel'
import { PitchMap } from './PitchMap'
import { Celebration } from './Celebration'
import { Armband } from './Armband'
import { ScoreCard } from './ScoreCard'
import { LivePerspective } from './MomentScore'

interface LiveMatchStageProps {
  world: WorldState
  club: Club
  match: MatchReport
  playback: LivePlayback
  acting: boolean
  onPause: () => void
  onResume: () => void
  onJump: () => void
  onSpeed: (speed: LiveSpeed) => void
  onFinish: () => void
}

export function LiveMatchStage(props: LiveMatchStageProps) {
  const { world, club, match, playback, acting, onPause, onResume, onJump, onSpeed, onFinish } = props
  const stadium = stadiumCaption(world, match.homeId, club.stadium)

  return (
    <>
      <ScoreCard match={match} clubId={club.id} stadium={stadium} liveMinute={match.currentMinute}
        ended={playback.phase === 'ended'} />
      <LivePerspective match={match} />
      {playback.phase === 'ended' && (
        <div className="mb-3 text-center">
          <ScoreBridge match={match} until={match.currentMinute} />
          <p className="mb-2 text-sm text-muted" role="status">终场哨响，确认后查看评分与赛后报道。</p>
          <button type="button" className="btn-primary w-full justify-center" disabled={acting} onClick={onFinish}>
            完成比赛
          </button>
        </div>
      )}
      {playback.phase === 'ended' && <ClosingStory key={match.fixtureId} match={match} />}
      <Armband world={world} match={match} paused={playback.phase === 'paused'} />
      {playback.phase !== 'result' && playback.phase !== 'awaiting' && (
        <Celebration fixture={match.fixtureId} hint={playback.phase === 'playing'} />
      )}
      <FinalRoundBoard world={world} />
      <PitchMap world={world} match={match} playback={playback} />
      {playback.phase !== 'ended' && (
        <LiveControls
          phase={playback.phase}
          speed={playback.speed}
          onPause={onPause}
          onResume={onResume}
          onJump={onJump}
          onSpeed={onSpeed}
        />
      )}
      {match.stats ? (
        <MatchStatsPanel homeName={match.homeName} awayName={match.awayName} stats={match.stats} />
      ) : null}

      {playback.phase === 'paused' ? (
        <p className="mb-3 px-1 text-[11px] text-muted">比赛已暂停，点击继续恢复实时播放。</p>
      ) : null}
      <section className="mb-4">
        <SectionTitle right={<span className="chip">{playback.phase === 'ended' ? '90\'' : `${match.currentMinute}'`}</span>}>
          实时直播
        </SectionTitle>
        <LiveFeed events={match.events} />
      </section>
    </>
  )
}
