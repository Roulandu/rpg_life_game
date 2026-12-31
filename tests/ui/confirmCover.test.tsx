import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {DirectionLock} from '../../src/ui/screens/matchday/DirectionLock'
it('中卫可对照手动与辅助，同一个委托键在预选后启用',()=>{
  const arm=vi.fn()
  render(<DirectionLock watch arm={arm} labels={['封住左路','封住右路']} take={vi.fn()}/>)
  const auto=screen.getByRole('button',{name:/自动把握时机/})
  expect(auto).toBeDisabled()
  fireEvent.click(screen.getByText('预选左侧'))
  expect(screen.getByText(/仍是手动/)).toBeVisible()
  expect(screen.getByText('封住右路')).toBeDisabled()
  expect(auto).toBeEnabled()
  expect(arm).not.toHaveBeenCalled()
  fireEvent.click(auto)
  expect(arm).toHaveBeenCalledWith(-1)
})
