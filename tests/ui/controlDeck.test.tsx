import {afterEach,it,expect,vi} from 'vitest'
import {cleanup,screen,render,fireEvent} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {KeyMomentCard} from '../../src/ui/screens/matchday/KeyMomentCard'

afterEach(cleanup)

it('连续回合以球场和一个操作区为主，单步招式可以展开选择',()=>{
  const {report}=playToKeyMoments()
  const m=report.keyMoments![0]
  render(<KeyMomentCard active={m} onChoose={vi.fn()} acting={false} onSkip={vi.fn()}/>)
  const menu=screen.getByRole('button',{name:/更多打法/})
  expect(menu).toHaveAttribute('aria-expanded','false')
  fireEvent.click(menu)
  expect(menu).toHaveAttribute('aria-expanded','true')
  expect(screen.getByText(m.options[0].labelZh)).toBeVisible()
})
