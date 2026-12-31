import {it,vi,expect} from 'vitest'
import {render,fireEvent,screen,within} from '@testing-library/react'
import {DirectionLock} from '../../src/ui/screens/matchday/DirectionLock'
it('定格后拇指原来的位置是可点选边，恢复后回到手动出脚',()=>{
  const take=vi.fn()
  const view=(watch:boolean)=><DirectionLock take={take} arm={vi.fn()} watch={watch} labels={['封住左路','封住右路']}/>
  const v=render(view(true))
  const rack=screen.getByLabelText('固定出手区')
  const left=within(rack).getByRole('button',{name:'预选左侧'})
  expect(left).toBeEnabled()
  fireEvent.click(left)
  expect(screen.getByText(/恢复后启用/)).toBeVisible()
  v.rerender(view(false))
  fireEvent.click(within(screen.getByLabelText('固定出手区')).getByText('现在封住左路'))
  expect(take).toHaveBeenCalledExactlyOnceWith(30)
})
