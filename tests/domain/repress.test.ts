import {it,expect} from 'vitest'
import {controlWindow,manualChoice,timedDefense} from '../../src/domain/duel'
import {academyTrial} from '../../src/domain'
it('前锋反抢只有时机和方向同时正确才拿回球，旧局不追溯',()=>{
  const m={...academyTrial(4,'burst',false),id:'km:read:carry:tempo:chase:60'}
  const o={...m.options[0],id:'seq:2:press',successChance:.01}
  const w=controlWindow(m,o.id)
  const x=w.run==='左'?30:70
  const take=(side:number,t:number)=>manualChoice(m,o,o.id+'@'+side+',57,65,'+t+',51',false)
  expect(timedDefense(m,o.id)).toBe(true)
  expect(take(x,w.timing)?.successChance).toBe(1)
  expect(take(100-x,w.timing)?.successChance).toBe(0)
  expect(take(x,0)?.successChance).toBe(0)
  expect(timedDefense({...m,id:'km:read:carry:tempo:60'},o.id)).toBe(false)
})
