import { contactKey, contactTitle, type Relationship, type WorldState } from '../../domain'
import { useGameStore } from '../../store'
import { Card, SectionTitle } from './Card'

export function StoryPanel({ world }: { world: WorldState }) {
  const press = world.office?.press
  const act = useGameStore(s => s.actOnCareer)
  if (!press) return null
  const recorded = world.office?.publicity?.posts.some(post => post.id === 'reply:' + press.fixture)
  return (
    <section>
      <SectionTitle>赛后采访与球迷反馈</SectionTitle>
      <Card className="mb-3 space-y-2 text-xs leading-relaxed">
        <p>{press.text}</p>
        <p className="text-muted">{press.fan} {press.room}</p>
        {press.response ? <p className="text-accent">{recorded ? '你已回应本场采访，反馈见社交动态。' : press.response}</p> : (
          <div className="grid gap-2">
            <button className="btn-secondary text-xs" onClick={() => void act({ type: 'debrief', id: 'credit' })}>
              感谢全队 · 队友信任 +2、球迷信任 +1
            </button>
            <button className="btn-secondary text-xs" onClick={() => void act({ type: 'debrief', id: 'pressure' })}>
              承担压力 · 球迷信任 +3、队友信任 −1
            </button>
            <button className="btn-secondary text-xs" onClick={() => void act({ type: 'debrief', id: 'challenge' })}>
              质疑战术 · 媒体 +5、队友信任 −3、赞助兴趣 −2
            </button>
          </div>
        )}
      </Card>
    </section>
  )
}

function relationshipValue(value: number) {
  return Math.round(value * 10) / 10
}

function contactAction(family: boolean, due?: number) {
  if (family) return '给家里打电话'
  return due ? '兑现约定' : '谈心约见'
}

export function ContactRow({ world, person, used }: { world: WorldState; person: Relationship; used: boolean }) {
  const act = useGameStore(s => s.actOnCareer)
  const memory = world.office?.connections?.[contactKey(person, world.clubId)]
  const family = person.role === 'family'
  const due = family ? undefined : memory?.due
  const locked = used || (!family && world.players[world.playerId].fitness < 10)
  const button = 'btn-secondary min-h-11 px-3 text-xs'
  return (
    <div className="scroll-mt-6 border-t border-line-soft pt-3" tabIndex={-1} data-focus={`visit-${person.id}`}>
      <p className="font-semibold">{person.nameZh} · {contactTitle(world, person)}</p>
      <p className="mt-1 text-muted">信任 {relationshipValue(person.trust)} · 紧张 {relationshipValue(person.tension)}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={button} aria-label={(due ? '兑现约定 · ' : '联系') + person.nameZh}
          disabled={locked} onClick={() => void act({ type: 'visit', id: person.id })}>{contactAction(family, due)}</button>
        <button className={button} aria-label={'听听' + person.nameZh + '的建议'} disabled={locked}
          onClick={() => void act({ type: 'listen', id: person.id })}>听取建议 · 缓解紧张</button>
      </div>
      {due && <p className="mt-1 text-warn">第 {due % world.totalWeeks || world.totalWeeks} 周结束前赴约 · 失约最多扣 3 点信任</p>}
      {memory && <Thread memory={memory} person={person} />}
    </div>
  )
}

type Memory = NonNullable<NonNullable<WorldState['office']>['connections']>[string]

function Thread({ memory, person }: { memory: Memory; person: Relationship }) {
  return (
      <details>
        <summary className="min-h-11 cursor-pointer py-3 text-muted">对话与共同回忆</summary>
        {memory.facts?.map((fact, i) => <div key={i} className="mb-2 leading-relaxed">
          <p className="text-muted">{fact.season} 第 {fact.week} 周第 {fact.day} 天 · {fact.kind} · 重要度 {fact.weight}</p>
          <p>{fact.text}</p>
          {fact.reply && <p className="text-accent">{person.nameZh}说“{fact.reply}”</p>}
        </div>)}
        {memory.digests?.map((d, i) => <p key={i} className="pb-2">四周回顾 · {d}</p>)}
        {memory.legacy?.map((entry, i) => <p key={i} className="pb-2">旧记录 · {entry}</p>)}
      </details>
  )
}

function postLabel(id: string) {
  if (id.startsWith('reply:')) return '赛后回应'
  return id.startsWith('interview:') ? '赛前表态' : '赛场回声'
}

export function MediaFeed({ world }: { world: WorldState }) {
  const feed = world.office?.publicity
  if (!feed) return null
  const rep = world.players[world.playerId].reputation
  return <section>
    <SectionTitle>社交动态</SectionTitle>
    <Card className="mb-3 space-y-2 text-xs leading-relaxed">
      <p className="font-semibold">球迷好感 {Math.round(rep.fanbase)} · 媒体声望 {Math.round(rep.media)}</p>
      <p>当前赞助兴趣 {feed.interest > 0 ? '+' : ''}{feed.interest} · 影响下一份代言的品牌等级</p>
      {!feed.posts.length && <p className="text-muted">发表赛前看法或踢完俱乐部比赛后，这里会收到反馈。</p>}
      {feed.posts.map((post, index) => <details key={post.id} open={index === 0} className="border-t border-line">
        <summary className="min-h-11 cursor-pointer py-3">
          {post.season} 第 {post.week} 周第 {post.day} 天 · {post.caption ? 'AI 短评 · ' + post.caption : postLabel(post.id)}
        </summary>
        <p>{post.text}</p>
        <p className="pb-2 text-muted">{post.feedback}</p>
      </details>)}
    </Card>
  </section>
}
