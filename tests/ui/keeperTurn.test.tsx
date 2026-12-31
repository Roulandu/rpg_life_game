import {it,expect,vi} from 'vitest'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,goalPlane} from '../../src/domain'
import {GloveSave,GloveReplay} from '../../src/ui/screens/matchday/GloveSave'
import {FeintShot} from '../../src/ui/screens/matchday/FeintShot'

it('高低球分别在球影和腰线留下轨迹，扑错高度复盘点明',()=>{
  const m={...academyTrial(1,'shield',true),kind:'save' as const,id:'km:defense:close:line:craft:tempo:glove:81'}
  const v=render(<GloveSave moment={m} id="reflex" submit={vi.fn()}/>)
  expect(screen.getByLabelText('门线腰高参照')).toBeInTheDocument()
  const end=goalPlane(m)
  v.rerender(<GloveReplay moment={m} id={'reflex@'+end.x+','+(100-end.y)+',65,65,62'}/>)
  expect(screen.getByLabelText('手套与射门落点')).toHaveTextContent(end.y<50?'球越过腰线':'球贴近草皮')
  expect(screen.getByText(/方向对了，高低相反/)).toBeVisible()
})
it('变向蹬地在射门前说清如何识破',()=>{
  const moment={...academyTrial(1,'ice',true),id:'km:read:carry:studyL:turn:44'}
  render(<FeintShot moment={moment} id="seq:2:shoot" choice={50} set={vi.fn()}/>)
  expect(screen.getByText(/二次蹬地/)).toBeVisible()
})


it('门将会反扑时先选角，确认射门才算出脚，定格期间不能调表',()=>{
  const moment={...academyTrial(1,'ice',true),id:'km:read:carry:wing:cinema:studyL:turn:44'}
  const submit=vi.fn()
  render(<ShotRead moment={moment} id="seq:2:shoot" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格瞄准'))
  expect(screen.queryByLabelText('出脚时机')).toBeNull()
  expect(screen.getByText(/恢复后再选角/)).toBeVisible()
  fireEvent.click(screen.getByText('恢复实时'))
  fireEvent.click(screen.getByText('左角'))
  expect(screen.getByText(/确认时才出脚/)).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('确认射门'))
  expect(submit).toHaveBeenCalledOnce()
})
