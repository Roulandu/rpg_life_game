import {expect,it} from 'vitest'
import {academyTrial,aimedOption,strikeFamily,type KeyMoment} from '../../src/domain'
import {markLine} from '../../src/domain/marking'

it('沿内侧五次卡位逼向边线，原地等球不能成功，旧回合仍按原选边处理',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:retry:track:wing:4',kind:'duel'}
  m.duel!.field!.role='DEF'
  const o={...m.options[0],id:'shoulder',labelZh:'侧身卡位'}
  m.options=[o]
  expect(strikeFamily(m,o)).toBe('jockey')
  const line=markLine(m)
  expect(line).toHaveLength(5)
  expect(new Set(line).size).toBeGreaterThan(2)
  expect(aimedOption(m,'shoulder@'+line.join(','))?.successChance).toBe(1)
  expect(aimedOption(m,'shoulder@50,50,50,50,50')?.successChance).toBe(0)
  expect(strikeFamily({...m,id:'km:defense:retry:wing:4'},o)).toBe('block')
})
