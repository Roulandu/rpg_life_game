import { describe, expect, it } from 'vitest'
import { ATTR_KEYS } from '../../src/domain/attributes'
import { getUserMatchFixture, simulateUserFixture } from '../../src/engine/match'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'

describe('man of the match', () => {
  it('uses the selected player rating instead of an unrelated random rating', () => {
    const world = generateWorld(testOptions({ seed: 24 }), TEST_NOW)
    const user = world.players[world.playerId]
    for (const key of ATTR_KEYS) user.attributes[key] = 92
    user.fitness = 100
    const fixture = getUserMatchFixture(world)
    expect(fixture).not.toBeNull()

    const report = simulateUserFixture(world, fixture!)

    expect(report.userRating).not.toBeNull()
    expect(report.motmName).toBe(user.name)
    expect(report.motmRating).toBe(report.userRating)
  })
})

import { createRng } from '../../src/lib'
import { pickManOfTheMatch } from '../../src/engine/matchReport'
import { playToKeyMoments } from '../fixtures/matchday'

it('回归: 7.5 分门将不会输给 7.3 分的候选人',()=>{
  const {world,report}=playToKeyMoments()
  const user=world.players[world.playerId]
  user.position='GK'
  const rng=createRng(0)
  rng.float=()=>7.3
  report.goals=[{minute:76,side:'away',scorerName:'对方前锋',scorerId:'forward'}]
  const best=pickManOfTheMatch(report,user,7.5,rng)
  expect(best.rating).toBe(7.5)
  expect(best.name).not.toBe('对方前锋')
})
