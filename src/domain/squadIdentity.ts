import defaults from '../../data/names/nationalities.json'
import { createRng, type Rng } from '../lib'
import { nationalPools, nationOf } from './international'
import { nameZhFor } from './names'
import type { Player, Position, Id } from './types'

export function rosterWeights(code: string) {
  if (code === 'ENG') return defaults.weights
  return [{ value: nationOf(code), weight: 70 }, { value: '英格兰', weight: 30 }]
}

export const NO_SPACE_NATIONALITIES = new Set(['中国', '日本', '韩国'])

export const SQUAD_POSITIONS: Position[] = [
  'GK', 'GK',
  'CB', 'CB', 'CB', 'CB',
  'LB', 'LB',
  'RB', 'RB',
  'DM', 'DM',
  'CM', 'CM', 'CM',
  'AM', 'AM',
  'LW', 'LW',
  'RW', 'RW',
  'ST', 'ST',
]

export function makeName(rng: Rng, nationality: string): string {
  const pool = nationalPools[nationality] ?? nationalPools['英格兰']
  const first = rng.pick(pool.first)
  const last = rng.pick(pool.last)
  return NO_SPACE_NATIONALITIES.has(nationality) ? `${last}${first}` : `${first} ${last}`
}

/**
 * 同一支球队的名单里不能有两个同名球员：名单、直播和最佳球员归属都会混淆。
 * 改名要落在生成阶段，赛后战绩与转会才有稳定的主语。
 */
export function reserveClubName(
  player: Pick<Player, 'name' | 'nameZh' | 'nationality'>,
  clubId: Id,
  index: number,
  seed: number,
  taken: Set<string>,
): void {
  let name = player.name
  for (let attempt = 0; attempt < 14 && taken.has(nameZhFor(name, player.nationality)); attempt += 1) {
    name = makeName(createRng(seed, 'player-name', clubId, index, attempt), player.nationality)
  }
  player.name = name
  player.nameZh = nameZhFor(name, player.nationality)
  taken.add(player.nameZh)
}

/** 与完整世界共用种子、姓名去重和阵容顺序，不为背景冠军队常驻创建属性与合同。 */
export function squadIdentities(seed: number, club: string) {
  const taken = new Set<string>()
  const weights = rosterWeights(club.split(':')[1])
  return SQUAD_POSITIONS.map((position, index) => {
    const rng = createRng(seed, 'player', club, index)
    const nationality = rng.weighted(weights)
    const name = makeName(rng, nationality)
    const id = 'player:' + club + ':' + String(index + 1).padStart(2, '0')
    const p = { id, name, nameZh: nameZhFor(name, nationality), nationality, position }
    reserveClubName(p, club, index, seed, taken)
    return p
  })
}
