import {it,expect} from 'vitest'
import {keeperPose} from '../../src/domain/shotRead'
import {academyTrial,aimedOption,type KeyMoment} from '../../src/domain'

it('勺子点球中门将已偏移但仍能回中，不说完全没动',()=>{
  const m:KeyMoment={...academyTrial(1,'ice',false),id:'km:read:penalty:2:76',kind:'penalty'}
  delete m.sequence
  m.options=[{...m.options[0],id:'panenka',goalOnSuccess:true}]
  const beat=Array.from({length:100},(_,i)=>i).find(t=>{
    const tilt=keeperPose(m,t).t
    return tilt>.3 && tilt<.6
  })!
  const outcome=aimedOption(m,'panenka@50,16,52,'+beat+',50')
  expect(outcome?.successChance).toBe(0)
  expect(outcome?.labelZh).toContain('重心已偏')
})
