import {it,expect} from 'vitest'
import {academyTrial,filmRead,type KeyMoment} from '../../src/domain'
import {applyFilm} from '../../src/domain/opponentRead'
import {playToKeyMoments} from '../fixtures/matchday'
it('补射入网优先于惯用角研究，回防者会抢第二点',()=>{
  const {report}=playToKeyMoments()
  report.status='final'
  const clip=report.keyMoments![0]
  Object.assign(clip,{kind:'throughBall',directed:true,minute:83,sequence:['seq:1:long@39,16,48,44,50','seq:2:rebound@39,16,76,67,50'],
    outcome:{optionId:'seq:2:rebound@39,16,76,67,50',goal:true,success:true}})
  const read=filmRead(report)
  expect(read).toMatchObject({kind:'rebound',side:'L',minute:83})
  const m:KeyMoment={...academyTrial(2,'ice',false),id:'km:read:lanes:craft:cinema:48',kind:'throughBall'}
  applyFilm([m],read)
  expect(m.id).toContain(':reboundL:')
})

import {shotResult} from '../../src/domain/shotRead'
it('回追者只封堵上轮同侧慢半拍的补射，快速出脚有机会',()=>{
  const m={...academyTrial(2,'ice',false),id:'km:read:lanes:craft:cinema:reboundL:45'}
  const o={...m.options[0],id:'seq:2:rebound'}
  const shot=(x:number,timing:number)=>shotResult(m,o,o.id+'@'+[x,16,92,timing,50],{x,y:16,power:92,timing,curve:50,awake:false})
  expect(shot(39,80).labelZh).toContain('回追封堵')
  expect(shot(61,80).labelZh).not.toContain('回追封堵')
  expect(shot(39,19).labelZh).not.toContain('回追封堵')
})
