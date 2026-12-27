import { Award } from 'lucide-react'
import { legacyTitles, type WorldState } from '../../domain'
import { Card } from './Card'

export function LegacyTitles({ world }: { world: WorldState }) {
  const recap = legacyTitles(world)
  if (!recap) return null
  return <section aria-label="传奇结局" className="mb-4">
    <Card className="border-gold/30">
      <p className="text-xs font-semibold text-teal">球员生涯已结束</p>
      <h2 className="mt-1 text-lg font-semibold">传奇结局</h2>
      <p className="my-2 text-sm text-muted">
        {recap.years} 个赛季 · {recap.clubs} 家俱乐部 · {recap.apps} 次出场
      </p>
      {recap.titles.length === 0 && <p className="text-sm leading-relaxed">尚未获得传奇称号。你的赛季记录和荣誉仍可随时回看。</p>}
      <ul className="space-y-2">
        {recap.titles.map(t => <li key={t.name} className="card-soft p-3">
          <h3 className="flex items-center gap-2 text-sm font-bold"><Award size={16} className="text-gold" />{t.name}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t.reason}</p>
        </li>)}
      </ul>
    </Card>
  </section>
}
