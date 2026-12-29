import { useState } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { nicknameTitles, type NickFact, type SeasonStat, type WorldState } from '../../domain'
import type { GameStore } from '../../store'
import { nextFixtureOf, opponentOfClub } from '../gameHelpers'

type Season = NonNullable<GameStore['seasonTransition']>
type Recap = { season: Season; world: WorldState | null }

function headline(s: Season) {
  if (s.retired) return '告别赛季'
  if (s.champion) return s.promoted ? '夺冠升级' : '联赛冠军'
  if (s.promoted) return '升级成功'
  if (s.relegated) return '球队降级'
  const { goals, assists, appearances } = s.summary
  if (!appearances) return '联赛未出场'
  return goals + assists ? `参与 ${goals + assists} 球` : `出场 ${appearances} 次`
}

export function SeasonCover({ season }: { season: Season }) {
  const { summary, champion, relegated } = season
  const file = champion ? 'trophy.webp' : 'touchline.webp'
  const color = champion ? 'text-amber-200' : relegated ? 'text-rose-200' : 'text-white'
  return (
    <section aria-label="赛季封面" className="relative isolate -mx-5 -mt-1 flex min-h-32 flex-col justify-end overflow-hidden bg-[#0c1d16] px-5 py-4 sm:min-h-44">
      <img className={`absolute inset-0 -z-20 size-full object-cover object-top ${relegated ? 'saturate-25' : ''}`}
        alt="" src={import.meta.env.BASE_URL + file} />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(3,15,11,.88),rgba(3,15,11,.52)_46%,transparent_78%),linear-gradient(transparent_45%,rgba(3,15,11,.86))]" />
      <h3 className={`text-3xl font-black tracking-tight ${color}`}>{headline(season)}</h3>
      <p className="mt-2 break-words text-sm font-semibold text-white">
        {summary.clubName}{summary.leaguePosition > 0 && ` · 联赛第 ${summary.leaguePosition} 名`}
      </p>
    </section>
  )
}

function moments(world: WorldState, season: number) {
  const seen = new Set<string>()
  const rows = (world.office?.nicknames ?? []).flatMap(row =>
    [row.first, row.latest].map(game => ({ game, title: nicknameTitles[row.key] })))
  return rows.filter(({ game }) => {
    if (game.season !== season || seen.has(game.fixture)) return false
    seen.add(game.fixture)
    return true
  }).sort((a, b) => a.game.week - b.game.week)
}

function decisivePlay(f: NickFact) {
  if (f.winner) return `${f.winner}′ 制胜球`
  if (f.goals.length === 1 && !f.assists.length) return `${f.goals[0]}′ 进球`
  if (f.goals.length || f.assists.length) {
    return [f.goals.length && f.goals.length + ' 球', f.assists.length && f.assists.length + ' 助攻'].filter(Boolean).join(' · ')
  }
  return `${f.minutes} 分钟 · 评分 ${f.rating.toFixed(1)}`
}

export function SeasonMoments({ season, world }: Recap) {
  const [index, setIndex] = useState(0)
  if (!world) return null
  const rows = moments(world, season.season)
  if (!rows.length) return <Appearances world={world} season={season} />
  const { game, title } = rows[index % rows.length]
  return (
    <section aria-label="赛季瞬间" className="mt-3 flex items-center gap-2 border-l-2 border-gold pl-3">
      <div className="min-w-0 flex-1 text-sm" aria-live="polite">
        <p className="text-xs font-semibold text-gold">第 {game.week} 周 · {title} · {decisivePlay(game)}</p>
        <p className="mt-1 break-words font-semibold">{game.team} {game.scored}–{game.conceded} {game.opponent}</p>
      </div>
      {rows.length > 1 && (
        <button type="button" aria-label="下一段赛季回忆" onClick={() => setIndex((index + 1) % rows.length)}
          className="btn-ghost min-h-11 shrink-0 gap-1 px-2 text-xs tabular-nums">
          {index + 1}/{rows.length}<ChevronRight size={16} aria-hidden />
        </button>
      )}
    </section>
  )
}

function validStarts(row?: SeasonStat): row is SeasonStat {
  return !!row && Number.isInteger(row.appearances) && Number.isInteger(row.starts)
    && row.starts >= 0 && row.starts <= row.appearances
}

function Appearances({ world, season }: { world: WorldState; season: Season }) {
  const stats = world.players[world.playerId]?.careerStats ?? []
  const year = stats.find(row => row?.season === season.season)
  if (!validStarts(year) || !year.appearances || year.appearances !== season.summary.appearances) return null
  const prior = stats.find(row => row?.season === season.season - 1)
  const diff = validStarts(prior) ? year.starts - prior.starts : 0
  return (
    <section aria-label="联赛出场回顾" className="mt-3 border-l-2 border-accent pl-3 text-sm">
      首发 {year.starts} 次 · 替补 {year.appearances - year.starts} 次
      {diff !== 0 && <p className="mt-1 text-xs text-muted">比上季{diff > 0 ? '多' : '少'} {Math.abs(diff)} 次首发</p>}
    </section>
  )
}

export function SeasonOpening({ season, world }: Recap) {
  if (season.retired) return (
    <p className="mt-3 text-sm text-gold">你宣布退役。{season.retirementReason}</p>
  )
  if (!world || world.season !== season.newSeason) return null
  const club = world.clubs[world.clubId]
  const next = nextFixtureOf(world, world.clubId)
  if (!club || !next) return null
  const opponent = opponentOfClub(world, next, club.id)
  if (!opponent) return null
  const league = world.leagues[next.competitionId]
  const venue = next.neutral ? '中立场对阵' : next.homeId === club.id ? '主场迎战' : '客场挑战'
  return (
    <section aria-label="新季首战" className="mt-3 border-t border-line pt-3">
      <p className="flex flex-wrap items-center gap-1 text-xs font-semibold text-accent">
        <ArrowRight size={14} aria-hidden /> 新季首战{league && ` · ${league.nameZh}`} · 第 {next.week} 周
      </p>
      <p className="mt-1 break-words text-sm font-semibold">
        {club.nameZh} · {venue}{opponent.nameZh}
      </p>
    </section>
  )
}
