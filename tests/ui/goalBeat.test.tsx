import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {ScoreBridge} from '../../src/ui/screens/matchday/ScoreBridge'

it('进球分镜从真实阵容取号码，按当时比分叙述，缺失记录不猜',()=>{
  const {report:r}=playToKeyMoments()
  const p=r.lineups!.away[1]
  r.keyMoments=[]
  r.goals=[{minute:5,scorerId:'a',scorerName:'阿布',side:'home'},
    {minute:42,scorerId:p.id,scorerName:'里奥',side:'away',assistName:'安东'},
    {minute:80,scorerId:'b',scorerName:'未到场',side:'away'}]
  render(<ScoreBridge match={r} until={48}/>)
  fireEvent.click(screen.getByRole('button',{name:/回放 42/}))
  const panel=screen.getByLabelText('进球分镜')
  expect(panel).toHaveTextContent(p.number+' 号')
  expect(panel).toHaveTextContent(/里奥.*扳平.*1–1/)
  expect(panel).toHaveTextContent(/安东.*助攻/)
  expect(screen.queryByText('未到场')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:/回放 5/}))
  expect(screen.getByLabelText('进球分镜')).not.toHaveTextContent(/助攻|号/)
})
