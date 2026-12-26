import { leagueRules, regionalIdentity } from '../domain'
import catalog from '../../data/countries/regions.json'
import type { ClubSeed, CountryPack, LeagueSeed, NamePool } from './datapack'

type Profile = typeof catalog.profiles[number]
const styles = ['counter', 'direct', 'possession', 'highPress'] as const
const palette = ['#65338f', '#10604c', '#b52c3d', '#204c98', '#b56713', '#27344b']

function regionalClub(p: Profile, i: number): ClubSeed {
  const tier = i < 20 ? 1 : 2
  const { id, name, strength, city, serial } = regionalIdentity(p, i)
  return {
    id, tier, city, nameZh: name,
    nameEn: [p.code, 'Athletic District', tier, serial].join(' '),
    reputation: strength,
    colors: { primary: palette[(i + p.reputation) % palette.length], secondary: '#ffffff' },
    style: styles[(i + p.reputation) % styles.length], stadium: name + '公园球场',
  }
}

function division(p: Profile, tier: 1 | 2): LeagueSeed {
  const { movement } = leagueRules(p.code)
  return {
    id: 'league:' + p.code + ':' + tier, tier,
    nameZh: p.nameZh + (tier === 1 ? '星耀联赛' : '挑战联赛'),
    reputation: p.reputation - (tier === 1 ? 0 : 18),
    promotionSlots: tier === 1 ? 0 : movement, relegationSlots: tier === 1 ? movement : 0,
  }
}

export function regionalPacks(pools: Record<string, NamePool>): CountryPack[] {
  return catalog.profiles.map(p => ({
    code: p.code, nameZh: p.nameZh,
    clubs: Array.from({ length: 40 }, (_, i) => regionalClub(p, i)),
    leagues: [division(p, 1), division(p, 2)],
    namePools: { [p.nameZh]: pools[p.nameZh] },
    nationalityWeights: [{ value: p.nameZh, weight: 70 }, { value: '英格兰', weight: 30 }],
  }))
}
