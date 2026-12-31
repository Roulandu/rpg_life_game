import { it, expect } from 'vitest'
import { academyTrial } from '../../src/domain/academy'
import { sequenceView } from '../../src/domain/sequence'
import { strikeFamily, aimedOption } from '../../src/domain/pitchStory'

it('地面解围不出现手套绝技，大脚与控球是不同的动作', () => {
  const m = academyTrial(4,'shield',true)
  m.kind = 'clearance'
  m.id = 'km:lanes:exit:1'
  m.duel!.field!.role = 'GK'
  m.duel!.field!.style = { core:'wall', evolved:true, rank: 5, move:'save', signature:'指尖托横梁' }
  m.sequence = []
  const names = sequenceView(m)!.options.map(o=>o.labelZh)
  expect(names).toContain('长传找边锋')
  expect(names.join('')).not.toMatch(/指尖托横梁|滑铲|断球/)
  m.options = ['hoof','calm'].map(id=>({...m.options[0],id}))
  expect(m.options.map(o=>strikeFamily(m,o))).toEqual(['hoof','calm'])
  expect(aimedOption(m,'hoof@24,20,90,50,50')?.successChance).toBe(1)
  expect(aimedOption(m,'hoof@24,20,20,50,50')?.successChance).toBe(0)
})
it('踢向边线按封堵和选边结算，与大脚的力度无关',()=>{
  const m=academyTrial(2,'shield',true)
  m.id='km:lanes:exit:craft:tempo:1'
  m.kind='clearance'
  m.options=[{...m.options[0],id:'touchline'}]
  const hit=(x:number,power:number)=>aimedOption(m,'touchline@'+x+',36,'+power+',57,50')!.successChance
  expect(hit(6,32)+hit(94,32)).toBe(1)
  expect(hit(6,32)).toBe(hit(6,88))
  expect(hit(50,88)).toBe(0)
})
