import { expect,it } from 'vitest'
import {academyTrial,sequenceView,controlWindow,touchTarget,type KeyMoment} from '../../src/domain'

function afterSave() {
  const m:KeyMoment={...academyTrial(2,'shield',true),kind:'save',id:'km:defense:close:retry:lanes:craft:23'}
  m.duel!.field!.role='GK'
  const id='seq:1:block'
  m.sequence=[id+'@'+touchTarget(m,id).x+',57,65,'+controlWindow(m,id).timing+',50']
  return m
}

it('门将组织反击：短传、手抛和高球都不能把传准直接等同助攻',()=>{
  const m=afterSave()
  const choices=sequenceView(m)!.options
  expect(choices.map(o=>o.labelZh)).toEqual(['手抛快发','短传组织','长传争顶'])
  expect(choices.every(o=>!o.assistOnSuccess)).toBe(true)
  const read=(power:number)=>sequenceView({...m,sequence:[...m.sequence!,'seq:2:punt@24,20,'+power+',50,50']})!
  expect(read(10).last!.success).toBe(false)
  expect(read(82).last!.success).toBe(true)
  expect(read(82).last!.option.assistOnSuccess).toBe(false)
})

it('回归: 解围传给队友不能被写成包夹，实战滑铲对应独立输入',()=>{
  const m=afterSave()
  m.plan='link'
  m.sequence=[]
  m.kind='clearance'
  m.id='km:lanes:exit:craft:5'
  m.duel!.field!.role='DEF'
  expect(sequenceView(m)!.options.find(o=>o.id==='seq:1:link')?.labelZh).toMatch(/接应/)
  m.kind='duel'
  m.id='km:defense:retry:lanes:craft:4'
  expect(sequenceView(m)!.options.some(o=>o.id==='seq:1:slide')).toBe(true)
})

it('守门员搭档封角后扑救失手，不能套用两人中间带走球',()=>{
  const m=afterSave()
  m.plan='link'
  m.sequence=['seq:1:link@30,57,65,0,51']
  expect(sequenceView(m)!.last!.line).toContain('没能拿住来球')
  expect(sequenceView(m)!.last!.line).not.toContain('两人之间')
})

it.each(['GK','DEF'] as const)('%s 长传到边锋脚下之后不再由自己传一脚',role=>{
  const m=afterSave()
  m.duel!.field!.role=role
  m.kind='clearance'
  m.id='km:lanes:exit:craft:tempo:finish:4'
  m.sequence=['seq:1:anticipate@24,20,82,50,50']
  expect(sequenceView(m)!.last?.success).toBe(true)
  expect(sequenceView(m)!.stage).toBe('done')
  expect(sequenceView(m)!.options).toHaveLength(0)
})
