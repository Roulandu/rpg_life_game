import {it,expect} from 'vitest'
import {academyTrial} from '../../src/domain'
import {passLane,readPass} from '../../src/domain/lanes'
const m={...academyTrial(3,'vision',false),id:'km:read:lanes:craft:wing:rushline:readback:cinema:2'}
const pass='seq:1:split'
it.each([-1,1])('普通线路被卡住，弧线要绕开后卫且不能越界 %s',side=>{
  const time=Array.from({length:100},(_,i)=>i).find(t=>passLane(m,pass,t).side===side)!
  const x=50+26*side
  function send(curve:number,pair=false) {
    const id=pass+'@'+[x,42,58,time,curve]
    return readPass({...m,pressureRead:pair},m.options[0],id,{x,y:42,power:58,timing:time,curve})
  }
  expect(send(50).successChance).toBe(0)
  expect(send(50+side*27).successChance).toBe(1)
  expect(send(50+side*7).successChance).toBe(0)
  expect(send(50+side*49).labelZh).toContain('出界')
  expect(send(50-side*27).successChance).toBe(0)
})
it('补防人已经封死两侧时不能靠弧线穿人',()=>{
  const x=passLane(m,pass,0).side<0?24:76
  const aim={x,y:42,power:58,timing:0,curve:x}
  expect(readPass({...m,pressureRead:true},m.options[0],pass+'@'+x+',42,58,0,'+x,aim).successChance).toBe(0)
})
