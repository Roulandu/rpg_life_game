import { expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { academyTrial } from '../../src/domain'
import { ShotRead } from '../../src/ui/screens/matchday/ShotRead'

it('电梯球可蓄力选择上角，手操保留力度和落点',()=>{
  const submit=vi.fn()
  render(<ShotRead moment={{...academyTrial(2,'ice',false),id:'km:read:lanes:12'}} id="kick:1:dip" awake={false} submit={submit}/>)
  expect(screen.getByText(/电梯球.*上角/)).toBeVisible()
  fireEvent.change(screen.getByLabelText('射门力度'),{target:{value:'91'}})
  fireEvent.click(screen.getByRole('button',{name:'左上角'}))
  expect(submit.mock.calls[0][0]).toMatch(/^kick:1:dip@39,11,91,/)
})
