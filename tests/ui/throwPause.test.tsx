import {it,vi,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {KeeperThrow} from '../../src/ui/screens/matchday/KeeperOutlet'
import {academyTrial} from '../../src/domain'

it('定格手抛先预选，可改线且恢复后仍要亲自出手',()=>{
  const m={...academyTrial(2,'shield',true),id:'km:defense:close:cinema:livefoot:82',kind:'save' as const}
  const submit=vi.fn()
  render(<KeeperThrow moment={m} id="seq:2:throw" awake submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByLabelText('点选左翼接应'))
  fireEvent.click(screen.getByText('预选右翼'))
  expect(screen.getByText('预选右翼')).toHaveAttribute('aria-pressed','true')
  fireEvent.click(screen.getByText(/恢复实时/))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(/现在抛向右翼/))
  expect(submit.mock.calls[0][0]).toMatch(/@76,42,48,\d+,50!$/)
})


it.each(['左','右'])('预选%s翼，恢复时出手键留在本侧且能换边',side=>{
  const trial=academyTrial(3,'shield',true)
  const give=vi.fn()
  render(<KeeperThrow moment={{...trial,kind:'save'}} id="seq:2:throw" awake={false} submit={give}/>)
  fireEvent.click(screen.getByText('定格读球'))
  const btn=screen.getByText('预选'+side+'翼')
  fireEvent.click(btn)
  fireEvent.click(screen.getByText(/恢复实时/))
  expect(screen.getByText('现在抛向'+side+'翼').closest('button')).toBe(btn)
  fireEvent.click(screen.getByText('换边'))
  expect(give).not.toHaveBeenCalled()
  expect(screen.getByText('抛向左翼')).toBeVisible()
})
