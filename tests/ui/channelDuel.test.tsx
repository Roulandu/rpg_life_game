import {expect,it,vi} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {Backpedal} from '../../src/ui/screens/matchday/Backpedal'

it('以对手接应跑动决定封内线或外压，不再提前给出整条路线',()=>{
  const m={...academyTrial(1,'shield',true),id:'km:defense:track:lanes:craft:cinema:61'}
  const submit=vi.fn()
  render(<Backpedal moment={m} id="seq:1:jockey" awake={false} submit={submit}/>)
  expect(screen.getByLabelText('无球接应')).toBeVisible()
  expect(screen.queryByText(/沿亮圈/)).toBeNull()
  for(let i=0;i<5;i++)fireEvent.click(screen.getByText(i%2?'压向边路':'封住内线'))
  expect(submit).toHaveBeenCalledOnce()
  expect(submit.mock.calls[0][0]).toMatch(/^seq:1:jockey@\d+,\d+,\d+,\d+,\d+$/)
})
