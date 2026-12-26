import pack from '../../data/countries/nationalTeams.json'
import { fixtureDayOf } from './calendar'
import type { Fixture } from './matchTypes'

export const competitionWeeks = {
  domestic: [4, 9, 14, 19, 26, 34],
  continental: [3, 8, 13, 18, 24, 29, 33, 36, 37],
  international: pack.weeks,
}

const domesticRounds = ['资格赛', '32 强', '16 强', '八强', '半决赛', '决赛']
const knockoutRounds = ['八强', '半决赛', '决赛']

export function competitionStage(id: string, round: number): string {
  const label = '第 ' + round + ' 轮'
  if (id.startsWith('cup:')) return domesticRounds[round - 1] ?? label
  if (id === 'national') return '国际比赛日'
  if (id !== 'continental') return label
  return round <= 6 ? '小组赛' + label : knockoutRounds[round - 7] ?? label
}

/** 周中杯赛与周末联赛可以共存，每支队同日只允许一个对阵。 */
export function uniqueMatchDays(fixtures: Record<string, Fixture>): boolean {
  const busy = new Set<string>()
  for (const f of Object.values(fixtures)) {
    const date = [f.season, f.week, fixtureDayOf(f)].join('/') + '/'
    for (const club of [f.homeId, f.awayId]) {
      if (busy.has(date + club)) return false
      busy.add(date + club)
    }
  }
  return true
}
const prizes = [
  { label: '小组赛胜场', amount: 100000, reputation: 1 },
  { label: '八强胜场', amount: 500000, reputation: 2 },
  { label: '半决赛胜场', amount: 1000000, reputation: 3 },
  { label: '冠军', amount: 3000000, reputation: 6 },
] as const

/** 输入从 1 开始的轮次，返回获胜方的奖金（便士）和洲际声望。 */
export function continentalPrize(round: number) {
  if (!Number.isInteger(round) || round < 1 || round > competitionWeeks.continental.length) return undefined
  return prizes[Math.max(0, round - 6)]
}
