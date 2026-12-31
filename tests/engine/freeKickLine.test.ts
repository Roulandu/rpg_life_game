import {it,expect} from 'vitest'
import {outcomeText} from '../../src/engine/keyMomentNarrative'
import {academyTrial} from '../../src/domain'

it.each([['layoff','后插上'],['cross','争顶']])('任意球 %s 的最后一触对应队友', (id,phrase)=>{
  const m={...academyTrial(1,'ice',true),kind:'freeKick' as const}
  const o={...m.options[0],id:id+'@25,42,51,47,50',goalOnSuccess:false,assistOnSuccess:true}
  for(const won of [false,true])expect(outcomeText(m,o,won,'林远')).toContain(phrase)
})
