import {it,expect} from 'vitest'
import {academyTrial} from '../../src/domain'
import {switchLane,jockeyResult} from '../../src/domain/marking'
it.each(['cutIn','overlap'])('根据实际落点计算截球，偏离线路不算拦截 %s',mode=>{
  const m={...academyTrial(2,'shield',true),id:'km:defense:track:line:cinema:'+mode+':82'}
  const x=switchLane(m)!.x
  const attempt=(target:number)=>jockeyResult(m,m.options[0],'seq:1:jockey@'+[target,66,65,50,50])
  expect(attempt(x).successChance).toBe(1)
  expect(attempt(x>50?6:94).successChance).toBe(0)
  expect(attempt(x).labelZh).not.toContain('/5')
})
