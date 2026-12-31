import { positionGroup, plans, type Route, type WorldState, displayName, POSITION_LABELS } from '../../../domain'
import { useGameStore } from '../../../store'
import { ComicFrame } from '../ComicFrame'
import { RecordedTouch } from '../matchday/DuelReplay'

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

export function inVideoRoom(w: WorldState) {
  const s = w.office?.pitch
  return !!s?.trial && !s.route && !w.lastMatch && !w.retired && s.club === w.clubId && !s.memories.length
}

export function VideoRoom({ world: w }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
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
      <div className="panel-ink flex min-h-48 flex-col justify-end p-4 sm:min-h-64">
        <ComicFrame scene="locker" focus="xMidYMin" />
        <span className="comic-kicker">签约第一天　/　{club.nameZh}</span>
        <h1 className="mt-2 text-3xl font-black italic">那一脚</h1>
        <p className="text-sm">{displayName(p)}　{w.office?.shirts?.byId[p.id]} 号 · {POSITION_LABELS[p.position]}</p>
      </div>
      <section className="space-y-2 p-4 text-sm leading-6">
        <strong className="text-accent">{club.coach.nameZh}把决选录像倒了回去。</strong>
        <p>“{trial.success ? '这一下，判断得不错。' : '丢球没关系。再来一次，你打算怎么处理？'}{stake[story.tier!] }”</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">回看决选 · {trial.line.split('，').at(-1)}</summary>
          <RecordedTouch defense={defender} id={trial.path.at(-1)!} success={trial.success} keeper={keeper} />
          <p>{trial.line}</p>
        </details>
        {mate && <p><b>{mate.nameZh}</b>指了指屏幕。{keeper ? '“我来封近角。你守门线，还是直接出击？”' : defender ? '“你顶上去，我来封他回传。咱俩一起夹他？”' : '“再碰上这阵势，我就往斜里跑。你敢传，我就敢接。”'}</p>}
      </section>
      {(Object.keys(plans) as Route[]).filter(id => id !== 'link' || mate).map((id, i) =>
        <button key={id} disabled={busy} className="episode-choice" onClick={() => void act({ type: 'gamePlan', route: id })}>
          <b>0{i + 1}</b><span><strong>{plans[id][0]}</strong>
            <span className="text-sm text-muted">{instructions(id, keeper, defender)}</span>
          </span><span className="ml-auto">↗</span>
        </button>)}
    </article>
  </main>
}
