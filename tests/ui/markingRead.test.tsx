import {it,vi,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {ChannelDuel} from '../../src/ui/screens/matchday/ChannelDuel'
import {academyTrial,channelStep} from '../../src/domain'
it('接应跑动有明确方向，失位解释当时的误判',()=>{
  const m={...academyTrial(2,'shield',true),id:'km:defense:track:line:cinema:82'}
  render(<ChannelDuel moment={m} id="seq:1:jockey" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('接应人跑动方向')).toBeVisible()
  const {wide}=channelStep(m,[])
  fireEvent.click(screen.getByText(wide?'封住内线':'压向边路'))
  expect(screen.getByRole('status')).toHaveTextContent(wide?'他套边，你封了内线':'他内收，你压向边路')
})
