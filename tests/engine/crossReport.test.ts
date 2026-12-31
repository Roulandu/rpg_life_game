import {it,expect} from 'vitest'
import {outcomeText} from '../../src/engine/keyMomentNarrative'
import {optionsFor} from '../../src/engine/data/keyMomentOptions'
import {strongPlayer} from '../fixtures/keyMomentKinds'
import {academyTrial} from '../../src/domain'

it.each(['bigChance','oneOnOne'] as const)('%s 横传失败不能归为本人射门',kind=>{
  const m={...academyTrial(4,'burst',false),kind}
  const option=optionsFor(kind,{player:strongPlayer(),isHome:true}).find(x=>x.id.startsWith('square'))!
  const o={...option,id:option.id+'@25,42,51,47,50'}
  expect(outcomeText(m,o,false,'林远')).toContain('横传')
  expect(outcomeText(m,o,false,'林远')).not.toContain('射门')
  expect(outcomeText(m,o,true,'林远')).toContain('队友破门')
})
