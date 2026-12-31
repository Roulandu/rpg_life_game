import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,sequenceView} from '../../src/domain'
import {StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {impact} from '../../src/ui/screens/matchday/ShotImpact'

function attempt(power:number){
  const id='seq:1:masterShot@39,23,'+power+',17,50'
  const m={...academyTrial(1,'ice',true),kind:'oneOnOne' as const,id:'km:read:carry:craft:wing:readback:cinema:83:chase:',sequence:[id]}
  m.duel!.field!.style={move:'mv_bottom_corner',rank:3,evolved:false,core:'finisher'}
  return {id,m}
}

it('83 分钟绝技抢早，真实球权还有回做机会，回放不能画成飞出底线',()=>{
  const {id,m}=attempt(62)
  expect(sequenceView(m)?.stage).toBe('loose')
  render(<StrikeReplay moment={m} id={id} success={false}/>)
  expect(screen.queryByText(/擦偏/)).toBeNull()
  expect(screen.getByText(/扑出脱手/)).toBeVisible()
  const end=impact(m,id,false,1)
  expect(end.catchAt).toBeDefined()
  expect(end.y).toBeGreaterThan(185)
  expect(end.x).toBeGreaterThan(100)
})

it('越过横梁已死球，不能留在禁区',()=>{
  const {id,m}=attempt(76)
  expect(sequenceView(m)?.stage).toBe('done')
  expect(impact(m,id,false,1).label).toBe('飞越横梁')
})
