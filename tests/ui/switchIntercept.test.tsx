import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {Backpedal,MarkReplay} from '../../src/ui/screens/matchday/Backpedal'
it('上轮外压后对手改打倒三角，选位一步封堵再复盘',()=>{
  const m={...academyTrial(2,'shield',true),id:'km:defense:track:line:cinema:cutIn:82'}
  const submit=vi.fn()
  const view=render(<Backpedal moment={m} id="kick:1:jockey" awake={false} submit={submit}/>)
  expect(screen.getByLabelText('预判传球落点')).toHaveTextContent('倒三角')
  fireEvent.click(screen.getByText('封中路'))
  expect(submit.mock.calls[0][0]).toBe('kick:1:jockey@50,66,65,50,50')
  view.rerender(<MarkReplay moment={m} id={submit.mock.calls[0][0]}/>)
  expect(screen.getByLabelText('截球复盘')).toHaveTextContent('封中路')
})
