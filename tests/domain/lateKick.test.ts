import {it,expect} from 'vitest'
import {academyTrial,showSide} from '../../src/domain'

it('强手先摆向反侧，触球前改向，老录像保持原判',()=>{
  const m=academyTrial(1,'shield',true)
  expect(showSide(m,.6,1)).toBe(1)
  m.id+=':disguise:'
  expect(showSide(m,.6,1)).toBe(-1)
  expect(showSide(m,1,1)).toBe(1)
})
