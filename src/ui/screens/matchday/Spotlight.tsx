import { clubIdentity, type MatchReport, type WorldState } from '../../../domain'
import { careerOffers } from '../../../store'

export function Spotlight({ world, match }: { world: WorldState; match: MatchReport }) {
  const game = world.office?.chronicle?.games?.find(g => g.fixture === match.fixtureId && g.season === match.season)
  if (!game || !game.minutes) return null
  const rep = world.players[world.playerId].reputation
  const offer = careerOffers(world).find(o => world.clubs[o.clubId].reputation >= 80)
  return <section aria-label="赛场回响" className="mb-3 rounded-xl border-l-4 border-gold bg-card-2 p-3 text-sm">
    <div className="text-xs font-semibold text-muted">{clubIdentity(world)} · {game.stage}</div>
    {game.tags.length > 0 && <a className="flex min-h-11 items-center font-bold text-accent" href="#/profile?museum">
      {game.tags.join(' · ')} · 查看纪念 →
    </a>}
    <p className="mt-1">媒体声望 {Math.round(rep.media)} · 球迷支持 {Math.round(rep.fanbase)} · 到场 {match.attendance} 人</p>
    {offer && <a className="flex min-h-11 items-center text-accent" href="#/office?focus=contracts">
      {world.clubs[offer.clubId].nameZh} 已发出邀约 →
    </a>}
  </section>
}
