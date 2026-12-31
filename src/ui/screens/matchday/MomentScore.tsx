import {BenchView,EntryBoard,leftField} from './BenchView'
import { displayName, POSITION_LABELS, userEntryMinuteOf, type MatchReport } from '../../../domain'

function playerLine(match: MatchReport) {
  const p = match.lineups && [...match.lineups.home, ...match.lineups.away].find(item => item.isUser)
  const player = p ? `${p.number} 号 · ${displayName(p)}` : '你'
  const role = match.userStarted ? '首发' : '替补'
  const position = match.userPosition ? POSITION_LABELS[match.userPosition] : ''
  return `${player} · ${role}${position}`
}

export function MomentScore({ match, minute }: { match: MatchReport; minute: number }) {
  return (
    <section aria-label="本回合局势" className="sticky top-0 z-10 -mx-1 mb-3 border-b border-line bg-card px-1 py-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm font-bold">
        <span>{match.homeName}</span>
        <strong className="font-mono text-xl tabular-nums">{match.homeGoals} – {match.awayGoals}</strong>
        <span className="text-right">{match.awayName}</span>
      </div>
      <p className="mt-1 flex justify-between gap-2 text-xs font-semibold text-accent">
        <span>{playerLine(match)}</span><span>{minute}′</span>
      </p>
    </section>
  )
}

export function LivePerspective({match}:{match:MatchReport}){
  if(match.userPlayed && match.currentMinute<userEntryMinuteOf(match)) return <BenchView match={match}/>
  return <LiveIdentity match={match}/>
}

export function LiveIdentity({ match }: { match: MatchReport }) {
  const entry = userEntryMinuteOf(match)
  if (!match.userPlayed || match.currentMinute<entry) return null
  const exit=leftField(match)
  if(exit)return <p className="mb-2 font-bold text-sm">{exit.minute}′ 伤退 · 场边观战</p>
  if(!match.userStarted && match.currentMinute<entry+5)return <EntryBoard match={match} entry={entry}/>
  const position = match.userPosition ? POSITION_LABELS[match.userPosition] : ''
  return (
    <p className="mb-2 flex flex-wrap items-center justify-between gap-1 px-1 text-xs">
      <strong className="text-accent">{match.userStarted ? '首发' : `${entry}′ 替补`}{position}</strong>
      <span className="tabular-nums text-muted">{match.userGoals} 球　{match.userAssists} 助攻</span>
    </p>
  )
}
