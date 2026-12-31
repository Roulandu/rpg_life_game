import {it,expect,vi} from 'vitest'
import {screen,render,fireEvent} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
it('上轮射门有记录时出现反向假射，可以取消再出脚',()=>{
  const m={...academyTrial(1,'ice',false),id:'km:read:carry:wing:studyL:53'}
  const submit=vi.fn()
  render(<ShotRead moment={m} id="seq:2:shoot" awake={false} submit={submit}/>)
  expect(screen.getByText(/上场.*左侧/)).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'向右假射'}))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'取消假射'}))
  fireEvent.click(screen.getByRole('button',{name:'向右假射'}))
  fireEvent.click(screen.getByRole('button',{name:/左角/}))
  expect(submit.mock.calls[0][0]).toMatch(/,80$/)
})