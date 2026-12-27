import { replaceShirt } from './shirts'
import { nationOf, nationalPools } from '../domain'
import { ATTR_KEYS, clamp, emptyAttrInvestment, nameZhFor, overall, round1 } from '../domain'
import type { Club, Player, WorldState } from '../domain'
import { createRng } from '../lib'

function nameFor(club: Club, world: WorldState, id: string) {
  const rng = createRng(world.seed, 'academy-name', id)
  const used = new Set(club.squadIds.map(key => world.players[key].nameZh))
  const nationality = nationOf(club.countryCode)
  const pool = nationalPools[nationality]
  for (let i = 0; i < 50; i++) {
    const first = rng.pick(pool.first)
    const last = rng.pick(pool.last)
    const name = ['中国', '韩国', '日本'].includes(nationality) ? last + first : first + ' ' + last
    const nameZh = nameZhFor(name, nationality)
    if (!used.has(nameZh)) return { name, nameZh, nationality }
  }
  throw new Error('青训姓名池不足')
}

/** 按退役位置招募新人。属性依据该位置的技术特点生成，不继承个人进度和合同。 */
function recruit(world: WorldState, club: Club, former: Player, slot: number): Player {
  const season = world.season + 1
  const id = `academy:${season}:${club.id}:${slot}`
  const rng = createRng(world.seed, 'academy', id)
  const age = rng.int(17, 20)
  const attributes = { ...former.attributes }
  const prior = overall(former)
  const target = clamp(club.reputation - rng.int(6, 17), 35, 77)
  for (const key of ATTR_KEYS) {
    attributes[key] = round1(clamp(target + 0.7 * (attributes[key] - prior) + rng.normal(0, 4), 10, 88))
  }
  const wageWeekly = Math.round((target / 10) ** 3 * (club.tier === 1 ? 11 : 5)) * 100
  return {
    id, ...nameFor(club, world, id), age, birthYear: season - age,
    position: former.position, foot: rng.chance(0.25) ? 'L' : 'R', attributes,
    potential: clamp(target + rng.int(8, 22), 45, 95), exp: 0, lifetimeExp: 0,
    attrInvestment: emptyAttrInvestment(), moves: [], traits: [], isUser: false,
    fitness: 95, form: 50, morale: 65, confidence: 50, sharpness: 55, injury: null,
    clubId: club.id, squadRole: 'youth', value: wageWeekly * 130,
    contract: { clubId: club.id, wageWeekly, startSeason: season, endSeason: season + 2 },
    reputation: { local: 10, national: 0, continental: 0, world: 0, fanbase: 5, media: 0 },
    seasonStats: { ...former.seasonStats, season, appearances: 0, starts: 0, minutes: 0,
      goals: 0, assists: 0, ratingSum: 0, ratingCount: 0, yellowCards: 0, redCards: 0 },
    careerStats: [], history: [],
  }
}

export function retiring(world: WorldState, player: Player): boolean {
  if (player.isUser || player.age < 34) return false
  const retirementAge = createRng(world.seed, 'retirement', player.id).int(34, 39)
  return player.age >= retirementAge
}

export function replenishSquads(world: WorldState): void {
  const archive = world.retiredPlayers ??= {}
  for (const club of Object.values(world.clubs)) {
    club.squadIds.forEach((id, index) => {
      const player = world.players[id]
      if (!retiring(world, player)) return
      const replacement = recruit(world, club, player, index)
      archive[id] ??= {
        name: player.nameZh, clubId: club.id, season: world.season,
        history: player.history, finalGoals: player.seasonStats.goals,
      }
      club.squadIds[index] = replacement.id
      if (club.id === world.clubId) replaceShirt(world, id, replacement.id)
      world.players[replacement.id] = replacement
      delete world.players[id]
      const relation = world.relationships['rel:teammate:' + id]
      if (relation) relation.summary = `${player.nameZh} 已经挂靴，曾与你并肩作战。`
    })
  }
}
