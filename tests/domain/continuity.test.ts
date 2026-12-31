import {it,expect} from 'vitest'
import {academyTrial,followsPlan,sequenceView,passLane,type KeyMoment} from '../../src/domain'

const m:KeyMoment={...academyTrial(2,'ice',false),id:'km:read:carry:lanes:craft:tempo:finish:wing:readback:77',kind:'longShot',plan:'link'}
it('撞墙传切符合接应约定，不要求传到',()=>{
  expect(followsPlan(m,'seq:1:combine@24,42,58,50,50')).toBe(true)
  expect(followsPlan({...m,plan:'solo'},'seq:1:combine')).toBe(false)
})
it('外旋弧线超过该射法上限就越过横梁，不能再补射',()=>{
  const moment=structuredClone(m)
  delete moment.duel!.field!.style
  moment.duel!.field!.technique=true
  moment.sequence=['seq:1:arc@39,12,77,55,50']
  const view=sequenceView(moment)
  expect(view?.last?.line).toContain('越过横梁')
  expect(view?.stage).toBe('done')
  expect(sequenceView({...moment,id:moment.id.replace('readback:','')})?.stage).toBe('press')
})
it('新回合中卫会先试探再回收，防线在较晚时机可再次变向',()=>{
  const steps=Array.from({length:101},(_,i)=>passLane(m,'seq:1:combine',i).side)
  expect(steps.filter((side,i)=>i && side!==steps[i-1]).length).toBeGreaterThan(1)
})


it('绝技贴地推射发力 77 高出横梁时不能补射，旧回合可以读回原分支',()=>{
  const moment=structuredClone(m)
  moment.duel!.field!.style={move:'mv_bottom_corner',rank:3,evolved:false,core:'finisher'}
  moment.sequence=['seq:1:masterShot@39,23,77,65,50']
  const view=sequenceView(moment)
  expect(view?.last?.line).toContain('越过横梁')
  expect(view?.stage).toBe('done')
  expect(sequenceView({...moment,id:moment.id.replace('readback:','')})?.stage).toBe('loose')
})

