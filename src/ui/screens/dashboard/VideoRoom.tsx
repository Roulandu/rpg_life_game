import { positionGroup, plans, type Route, type WorldState, displayName, POSITION_LABELS } from '../../../domain'
import { useGameStore } from '../../../store'
import { ReactionFrame } from '../ReactionFrame'
import { ComicFrame } from '../ComicFrame'
import { FilmReview, coachRead, teammateRead } from './FilmReview'

const stake = {
  elite: '这里没人等新人慢慢适应。替补席叫到你的时候，第一脚就得有用。',
  promotion: '我们要冲上去。比分僵住的时候，我想看看你怎么破局。',
  town: '这座城的球迷就坐在边线后面。我们需要一个敢接球的人。',
}

function instructions(id: Route, keeper: boolean, defender: boolean) {
  if (keeper) return { link: '队友封近角，一起截断线路', solo: '提前出击，封住来球', safe: '稳守门线，等对方起脚' }[id]
  if (defender) return { link: '和队友协防包夹', solo: '抢先出击，断下来球', safe: '守住位置，封堵角度' }[id]
  return plans[id][1]
}

export { inVideoRoom } from './inVideoRoom'

export function VideoRoom({ world: w }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
  const notice = useGameStore(s=>s.notice)
  const busy = useGameStore(s => s.busy)
  const p = w.players[w.playerId]
  const club = w.clubs[w.clubId]
  const story = w.office!.pitch!
  const trial = story.trial!
  const mate = w.players[story.partner ?? '']
  const keeper = p.position === 'GK'
  const defender = positionGroup(p.position) === 'DEF'
  return <main className="mx-auto max-w-xl pb-8">
    <article className="episode bg-card">
      <div className="panel-ink flex min-h-32 flex-col justify-end p-3 sm:min-h-40">
        <ComicFrame scene="locker" focus="xMidYMin" />
        <span className="comic-kicker">签约第一天　/　{club.nameZh}</span>
        <h1 className="mt-2 text-3xl font-black italic">那一脚</h1>
        <p className="text-sm">{displayName(p)}　{w.office?.shirts?.byId[p.id]} 号 · {POSITION_LABELS[p.position]}</p>
      </div>
      <section className="film-room">
        <FilmReview trial={trial} keeper={keeper} defender={defender} />
        <div className="film-line">
          <ReactionFrame pose="mentor" label="教练特写"/>
          <div><b>{club.coach.nameZh}　/　教练</b>
            <p>“{coachRead(trial)}{stake[story.tier!]}”</p>
          </div>
        </div>
        {mate && <div className="film-line">
          <ReactionFrame pose="partner" label="搭档特写"/>
          <div><b>{mate.nameZh}　/　搭档</b>
            <p>“{teammateRead(trial, keeper, defender)}”</p>
          </div>
        </div>}
      </section>
      {(Object.keys(plans) as Route[]).filter(id => id !== 'link' || mate).map((id, i) =>
        <button key={id} disabled={busy} className="episode-choice" onClick={() => void act({ type: 'gamePlan', route: id })}>
          <b>0{i + 1}</b><span><strong>{plans[id][0]}</strong>
            <span className="text-sm text-muted">{instructions(id, keeper, defender)}</span>
          </span><span className="ml-auto">↗</span>
        </button>)}
    </article>
    {notice && <p role="status" className="my-3 text-center text-xs text-muted">{notice}</p>}
  </main>
}
