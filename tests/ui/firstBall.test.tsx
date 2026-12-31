import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {DefenseLedger} from '../../src/ui/screens/matchday/DefenseLedger'
import {SequenceChoices} from '../../src/ui/screens/matchday/SequenceChoices'
import {AerialRead} from '../../src/ui/screens/matchday/AerialRead'

it('曼彻斯特织工全场三次首扑计入同一口径，补救另列',()=>{
  const moments=[75,83,85].map(minute=>{
    const m:KeyMoment={...academyTrial(1,'shield',true),minute,kind:'save',id:'km:defense:close:retry:lanes:craft:wing:readback:'+minute,
      roll:.99,sequence:minute===75?['seq:1:block','seq:2:recover']:undefined}
    m.outcome={success:true,optionId:'block',textZh:'拦住',goal:false,assist:false,ratingDelta:0,moraleDelta:0,coachDelta:0}
    return m
  })
  render(<DefenseLedger moments={moments}/>)
  expect(screen.getByLabelText('防守与出球')).toHaveTextContent('全场扑救成功 2/3')
  expect(screen.getByLabelText('防守与出球')).toHaveTextContent('补救成功')
})
it('地面约定可从提示直接执行',()=>{
  const moment:KeyMoment={...academyTrial(1,'ice',false),plan:'solo',id:'km:read:carry:lanes:craft:wing:readback:2'}
  render(<SequenceChoices moment={moment} practice acting={false} choose={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button',{name:/按约定.*虚晃/}))
  expect(screen.getByText(/换招 · 约定/)).toBeVisible()
})
it('防守角球先卡位再解围',()=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'headerDuel',id:'km:air:defend:km:lanes:craft:wing:readback:2'}
  const submit=vi.fn()
  render(<AerialRead moment={moment} id="seq:1:block" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('封前点'))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('起跳 · 顶向右侧'))
  expect(submit.mock.calls[0][0]).toMatch(/,91,/)
})
