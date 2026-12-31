import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {KeyMomentCard} from '../../src/ui/screens/matchday/KeyMomentCard'
it('误触跳过可以返回原回合，再确认才托管',()=>{
  const skip=vi.fn()
  render(<KeyMomentCard active={academyTrial(1,'ice',false)} acting={false} onChoose={vi.fn()} onSkip={skip}/>)
  const tap=()=>fireEvent.click(screen.getByText(/跳过剩余回合/))
  tap()
  expect(skip).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('继续手操'))
  tap()
  fireEvent.click(screen.getByText('确认托管本场'))
  expect(skip).toHaveBeenCalledOnce()
})
