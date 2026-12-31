import { it, expect } from 'vitest'
import { playToKeyMoments } from '../fixtures/matchday'
import { generateKeyMoments } from '../../src/engine/keyMomentGen'
import { createRng } from '../../src/lib'
import { outcomeText } from '../../src/engine/keyMomentNarrative'

it('生成可区分的解围动作，回放文案按动作区分长短出球', () => {
  const {world} = playToKeyMoments()
  const player = world.players[world.playerId]
  player.position = 'GK'
  const m = generateKeyMoments({player,rng:createRng(5),minutes:90,isHome:true}).find(m=>m.kind==='clearance')!
  expect(m.id).toContain(':exit:')
  const choice = m.options.find(o=>o.id==='calm')!
  expect(outcomeText(m,choice,true,'林远')).toMatch(/短传|接应/)
  expect(outcomeText(m,m.options.find(o=>o.id==='hoof')!,true,'林远')).toMatch(/长传|大脚/)
})