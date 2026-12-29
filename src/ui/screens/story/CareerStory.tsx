import { Link } from 'react-router-dom'
import type { WorldState } from '../../../domain'
import { careerChapter, development } from './chapter'
import { chaptersRemembered } from './memories'

export function CareerStory({ world, expanded = false }: { world: WorldState; expanded?: boolean }) {
  const chapter = careerChapter(world)
  const memories = chaptersRemembered(world)
  const live = Boolean(world.pendingDayPlan) || world.lastMatch?.status === 'live'
  const link = live ? '/match' : chapter.to
  return (
    <section className="mb-4 border-l-2 border-accent pl-4" aria-label="我的生涯主线">
      <p className="text-xs font-bold tracking-wide text-accent">生涯 · {chapter.title}</p>
      <h2 className="mt-1 text-lg font-bold">{chapter.goal}</h2>
      <p className="mt-1 text-sm leading-relaxed">{chapter.scene}</p>
      {!expanded && memories[0] && <p className="mt-2 text-sm text-muted">{memories[0]}</p>}
      {expanded && <ChapterDetails world={world} goal={chapter.goal} memories={memories} />}
      <StoryActions link={link} live={live} action={chapter.action} expanded={expanded} retired={world.retired} />
    </section>
  )
}

function ChapterDetails({ world, goal, memories }: { world: WorldState; goal: string; memories: string[] }) {
  const active = world.office?.challenges?.current?.status === 'active'
  const longTerm = active ? goal : world.retired ? '留下一段值得传承的生涯' : '站稳主力，争取冠军，留下自己的纪录'
  return (
    <div className="mt-3 space-y-2 text-sm leading-relaxed">
      <p>长期目标 · {longTerm}</p>
      <p>本阶段 · {development(world)}</p>
      {memories.length > 0 && <h3 className="pt-2 font-bold">那些还没翻篇的事</h3>}
      {memories.map((text, index) => <p key={index} className="border-t border-line py-2 text-muted">{text}</p>)}
    </div>
  )
}

function StoryActions({ link, live, action, expanded, retired }: {
  link: string; live: boolean; action: string; expanded: boolean; retired?: boolean
}) {
  return (
    <div className="mt-1 flex flex-wrap gap-x-5 text-sm font-semibold text-accent">
      <Link className="inline-flex min-h-11 items-center" to={link}>{live ? '回到球场' : action} →</Link>
      {!expanded && <Link className="inline-flex min-h-11 items-center" to="/timeline">生涯故事 →</Link>}
      {expanded && !retired && !live && <Link className="inline-flex min-h-11 items-center" to="/office?focus=people">联系人物 →</Link>}
    </div>
  )
}
