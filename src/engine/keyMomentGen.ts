import { positionGroup } from '../domain'
import type { KeyMoment, KeyMomentKind, KeyMomentOption, Player, WorldState } from '../domain'
import type { Rng } from '../lib'
import {
  KIND_PROMPTS,
  KIND_TITLES,
  KIND_TRIGGERS,
  optionsFor,
} from './data/keyMomentOptions'
import type { OpponentPair } from './data/scoreChance'

function kindPool(player: Player): KeyMomentKind[] {
  switch (positionGroup(player.position)) {
    case 'GK':
      return ['save', 'save', 'clearance', 'headerDuel']
    case 'DEF':
      return ['duel', 'duel', 'clearance', 'headerDuel', 'clearance', 'cross', 'freeKick']
    case 'MID':
      return [
        'throughBall',
        'bigChance',
        'duel',
        'penalty',
        'cross',
        'longShot',
        'freeKick',
        'counterAttack',
      ]
    case 'FWD':
      return [
        'bigChance',
        'bigChance',
        'penalty',
        'throughBall',
        'oneOnOne',
        'counterAttack',
        'headerDuel',
        'longShot',
        'cross',
      ]
  }
}

function countCap(minutes: number): number {
  if (minutes >= 70) return 7
  if (minutes >= 40) return 5
  return 3
}

/** 一次关键回合生成的全部输入；`opponents` 与 `psychBonus` 必须在这里备齐，之后不再改概率。 */
export interface KeyMomentRequest {
  player: Player
  rng: Rng
  minutes: number
  isHome: boolean
  startMinute?: number
  opponents?: OpponentPair | null
  signature?: import('../domain').Signature
  psychBonus?: number
}

export function generateKeyMoments(request: KeyMomentRequest): KeyMoment[] {
  const { player, rng, minutes, isHome, startMinute = 0, opponents = null, psychBonus = 0 } = request
  if (minutes <= 0) return []
  const windowStart = Math.max(1, startMinute + 2)
  const windowEnd = Math.min(89, startMinute + minutes - 1)
  if (windowEnd <= windowStart) return []

  const count = Math.min(rng.int(5, 7), countCap(minutes))
  const pool = rng.shuffle(kindPool(player))
  const moments: KeyMoment[] = []
  let lastMinute = windowStart - 1

  for (let index = 0; index < count; index += 1) {
    const kind = pool[index % pool.length] as KeyMomentKind
    const target =
      Math.round(windowStart + ((index + 1) * (windowEnd - windowStart)) / (count + 1)) +
      rng.int(-3, 3)
    const minute = Math.max(lastMinute + 1, Math.min(windowEnd, target))
    if (minute <= lastMinute) break
    lastMinute = minute
    const options = optionsFor(kind, { player, isHome, opponents, psychBonus, signature: request.signature })
    const safest = [...options].sort((a, b) => b.successChance - a.successChance)[0] as KeyMomentOption
    moments.push({
      id: `km:${player.id}:${index}`,
      minute,
      kind,
      titleZh: KIND_TITLES[kind],
      promptZh: KIND_PROMPTS[kind],
      triggerZh: KIND_TRIGGERS[kind],
      options,
      defaultOptionId: safest.id,
      roll: Math.round(rng.next() * 10000) / 10000,
    })
  }
  return moments
}

export function pendingKeyMoments(world: WorldState): KeyMoment[] {
  return (world.lastMatch?.keyMoments ?? []).filter((moment) => !moment.outcome)
}

export function hasPendingKeyMoments(world: WorldState): boolean {
  return pendingKeyMoments(world).length > 0
}
