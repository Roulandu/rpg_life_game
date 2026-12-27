import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { familyOptions, familyWeek, nationOf, type FamilyChoice, type Household, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

const choices: Record<FamilyChoice, string> = {
  enable: '开启感情线', disable: '关闭感情线', visit: '陪伴家人', meet: '认识同龄朋友',
  date: '安排约会', marry: '共同决定结婚', child: '迎接新成员', apart: '暂时两地生活',
  move: '全家搬迁 · £500', home: '回家定居', community: '一起做社区教练',
}

type Props = { world: WorldState; data: Household }

function Companion({ data }: Pick<Props, 'data'>) {
  const p = data.partner
  if (!data.romance) return <p>感情线已关闭。伴侣进度暂停，家人和子女记录保留。</p>
  if (!p) return <p>可以认识一位同龄朋友，双方愿意后开始交往。</p>
  return <div className="card-soft space-y-1 p-3">
    <p className="text-sm font-semibold">{p.name} · {p.married === undefined ? '相恋第 ' + (p.weeks + 1) + ' 周' :
      '结婚 ' + (p.weeks - p.married) + ' 周'} · 亲密 {p.bond}</p>
    <p>{p.married === undefined ? '交往满 4 周、亲密达到 70，可决定结婚。' :
      '婚后满 12 周、亲密达到 70，可迎接孩子。最多两个孩子，间隔至少一季。'}</p>
  </div>
}

function Life({ world, data }: Props) {
  const country = world.clubs[world.clubId].countryCode
  const adult = world.players[world.playerId].age >= 18
  if (world.retired) return <>
    {data.romance && data.partner && <p>{data.partner.name} · {data.partner.since} 年相识，已相伴 {data.partner.weeks} 周</p>}
    <p>{data.retirement ? '退役生活 · ' + choices[data.retirement] : '告别球场之后，你想怎样和家人共度周末？'}</p>
  </>
  return <>
    {adult ? <Companion data={data} /> : <p>年满 18 岁后可自主开启感情线。</p>}
    {data.home && data.home !== country && <div className="card-soft p-3">
      <p>家人在{nationOf(data.home)}，你在{nationOf(country)}。{data.apart ? '已选择两地生活。' : '是否一起搬迁？'}</p>
      <p>团聚需要 £500。每四周检查异地陪伴，长期疏远会影响家人信任和士气。</p>
    </div>}
    <p>{data.last === familyWeek(world) ? '本周已安排陪伴，下周可继续。' : '每周可安排一次家庭或感情活动。'}</p>
  </>
}

function Actions({ world, data }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const memories = data.memories.filter(m => !m.private || data.romance).slice(0, 5)
  return <div className="space-y-2 pb-3 text-xs leading-relaxed">
    <Life world={world} data={data} />
    {data.children.map(c => <p key={c.id}>{c.name} · {world.season - c.birth} 岁 · {c.birth} 年加入家庭</p>)}
    <div className="flex flex-wrap gap-2">
      {familyOptions(world).map(id => <button key={id} disabled={busy} className="btn-secondary min-h-11"
        onClick={() => void act({ type: 'familyLife', id })}>{choices[id]}</button>)}
    </div>
    {memories.map((m, i) => <p key={i} className="text-muted">{m.season} · 第 {m.week} 周　{m.text}</p>)}
  </div>
}

export function FamilyCard({ world, expanded = false }: { world: WorldState; expanded?: boolean }) {
  const [open, toggle] = useState(expanded)
  const data = world.office?.family
  if (!data) return null
  const family = Object.values(world.relationships).find(p => p.role === 'family')
  return <section className="card mb-3 px-4 py-2">
    <button className="flex min-h-11 w-full items-center gap-2 text-left" aria-expanded={open} onClick={() => toggle(!open)}>
      <span className="section-title">{expanded ? '家人近况' : '家庭生活'}</span>
      <span className="ml-auto text-xs text-teal">信任 {family?.trust ?? '—'} · 陪伴 {data.visits} 次</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <Actions world={world} data={data} />}
  </section>
}
