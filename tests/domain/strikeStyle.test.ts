import { expect, it } from 'vitest'
import { academyTrial, aimedOption, keeperPose, type KeyMoment } from '../../src/domain'

function finish(id:string, power:number, timing:number, y:number) {
  const m:KeyMoment = {...academyTrial(2,'ice',false),kind:'longShot',id:'km:read:lanes:craft:styles'}
  m.options=[{...m.options[0],goalOnSuccess:true,id}]
  const x = keeperPose(m,timing).direction > 0 ? 39 : 61
  return aimedOption(m,id+'@'+[x,y,power,timing,50].join(','))?.successChance
}

it.each([['dip',91,54,11],['power',90,24,16],['lowCorner',60,84,23],['curl',67,58,12]] as const)(
  '%s 有独立触球窗口，不能套用力度 77 和晚出脚', (id,power,time,y)=>{
    expect(finish(id,77,94,16)).toBe(0)
    expect(finish(id,power,time,y)).toBe(1)
    expect(finish(id,power,time,17)).toBe(id==='power'?1:0)
  })

it('回归: 旧存档未带新射法标记，按原判定重放电梯球',()=>{
  const m:KeyMoment={...academyTrial(2,'ice',false),kind:'longShot',id:'km:read:lanes:old:2:57'}
  m.options=[{...m.options[0],goalOnSuccess:true,id:'dip'}]
  const x=keeperPose(m,94).direction>0?39:61
  expect(aimedOption(m,'dip@'+x+',16,77,94,50')?.successChance).toBe(1)
})
