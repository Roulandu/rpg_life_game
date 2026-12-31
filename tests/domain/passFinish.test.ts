import {it,expect} from 'vitest'
import {academyTrial} from '../../src/domain/academy'
import {passLane} from '../../src/domain/lanes'
import {sequenceView} from '../../src/domain/sequence'

it('只有新回合手操传入空当才分开计算队友射门，历史回合按原方案重放',()=>{
  const m={...academyTrial(0,'vision',false),roll:.999}
  function run(id:string,blocked:boolean){
    const k={...m,id}
    const side=passLane(k,'seq:1:split',67).side
    const x=(side<0)===blocked?24:76
    return sequenceView({...k,sequence:['seq:1:split@'+x+',42,58,67,50']})!.last!
  }
  const old='km:read:lanes:craft:tempo:old'
  const fresh=old+':finish:'
  expect(run(old,false).option.assistOnSuccess).toBe(true)
  expect(run(fresh,false).option.assistOnSuccess).toBe(false)
  expect(run(fresh,false).line).toContain('门将扑出')
  expect(run(fresh,true).line).not.toContain('门将扑出')
})