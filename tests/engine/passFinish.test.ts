import {it,expect} from 'vitest'
import {passLane,sequenceView} from '../../src/domain'
import {resolveKeyMoment} from '../../src/engine/keyMoments'
import {recordPitchStory} from '../../src/engine/pitchStory'
import {importWorld,exportWorld} from '../../src/db'
import {playToKeyMoments} from '../fixtures/matchday'

function feed(scored:boolean) {
  const {report:r,world:w}=playToKeyMoments()
  const side=w.clubId===r.homeId?'home':'away'
  const mate=r.lineups![side].find(p=>!p.isUser && p.position!=='GK')!
  w.office!.pitch={mode:'manual',route:'link',club:w.clubId,partner:mate.id,memories:[],
    trial:{path:['seq:1:split'],line:'传球',success:true,scored:false}}
  const m=r.keyMoments![0]
  m.id+=':finish:'
  m.plan='link'
  m.roll=scored?.001:.999
  const before=[r.userAssists,r.goals.length,r.stats![side].shots]
  const id='seq:1:split'
  const x=passLane(m,id,54).side<0?76:24
  const input=id+'@'+x+',42,58,54,50'
  expect(resolveKeyMoment(w,m.id,input,{directed:true,advance:false})).toBe(r)
  return {r,w,m,side,mate,before} as const
}

it.each([true,false])('直塞交给约定队友，单独结算射门和守约，射入 %s',scored=>{
  const {r,w,m,side,mate,before}=feed(scored)
  expect(m.outcome).toMatchObject({success:true,assist:scored,goal:false})
  expect(sequenceView(m)?.last?.option.assistOnSuccess).toBe(scored)
  expect(r.userAssists).toBe(before[0]+Number(scored))
  expect(r.goals).toHaveLength(before[1]+Number(scored))
  expect(r.stats![side].shots).toBe(before[2]+1)
  if(scored) expect(r.goals.at(-1)?.scorerId).toBe(mate.id)
  else {
    expect(m.outcome?.textZh).toContain('门将扑出')
    expect(m.outcome?.textZh).not.toContain('助攻破门')
  }
  expect(importWorld(exportWorld(w)).lastMatch?.keyMoments?.[0]?.outcome).toEqual(m.outcome)
  r.status='final'
  recordPitchStory(w,r)
  expect(w.office!.pitch!.memories[0]).toMatchObject({kept:true,success:true})
  if(!scored) expect(w.office!.pitch!.memories[0].response).toContain('传到')
})
it('第一脚直塞后，对手在本场下一段反击补上第二个盯防人',()=>{
  const {report:r,world:w}=playToKeyMoments()
  const [m,next]=r.keyMoments!.filter(k=>k.sequence)
  m.id+=':finish:'
  next.id+=':finish:'
  m.roll=.001
  const id='seq:1:split'
  const x=passLane(m,id,54).side<0?76:24
  resolveKeyMoment(w,m.id,id+'@'+x+',42,58,54,50',{directed:true,advance:false})
  expect(next.pressureRead).toBe(true)
  expect(passLane(next,'seq:2:launch',1).closes).toBe(true)
  expect(importWorld(exportWorld(w)).lastMatch!.keyMoments!.find(k=>k.id===next.id)?.pressureRead).toBe(true)
})


it('81 分钟守约被扑与 86 分钟的制胜助攻分开解释',()=>{
  const {w,r,m,side,mate}=feed(false)
  r.status='final'
  m.minute=81
  r.goals=[{minute:86,side,scorerId:mate.id,isUser:false,isUserAssist:true,scorerName:'搭档'} as typeof r.goals[number]]
  r.homeGoals=Number(side==='home')
  r.awayGoals=Number(side==='away')
  recordPitchStory(w,r)
  expect(w.office!.pitch!.memories[0].response).toMatch(/86′.*制胜.*\n81′ 你传到了/)
})
