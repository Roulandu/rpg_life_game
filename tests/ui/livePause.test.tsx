import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {academyTrial} from '../../src/domain'
import {PressTrap} from '../../src/ui/screens/matchday/PressTrap'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {worldWithKeyMoments} from './matchdayWorld'
import {AdvanceAction} from '../../src/ui/screens/dashboard/AdvanceAction'

it.each([PressTrap,KeeperRead])('新中卫定格只供读球，恢复后亲自选择方向',Component=>{
  const moment={...academyTrial(6,'shield',true),kind:'duel' as const,id:'km:defense:retry:track:lanes:craft:tempo:wing:readback:cinema:livefoot:1'}
  moment.duel!.field!.role='DEF'
  const submit=vi.fn()
  render(<Component moment={moment} id="seq:1:link" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.queryByText('辅助调时')).toBeNull()
  const left=screen.getByText(/向左合围|封住左路|铲向左侧/)
  expect(left).toBeDisabled()
  fireEvent.click(screen.getByText(/恢复实时|恢复跑动/))
  fireEvent.click(left)
  expect(submit).toHaveBeenCalledOnce()
})
it('比赛入口区分预排和临场追加，不给固定上限',()=>{
  const world=worldWithKeyMoments()
  render(<MemoryRouter><AdvanceAction world={world} eventCount={0} pendingMatch resolvedMoments={0}
    totalMoments={3} busy={false} daysToMatch={4} onFastForward={vi.fn()} onAdvanceDay={vi.fn()} onPlan={vi.fn()}/></MemoryRouter>)
  expect(screen.getByText(/临场.*追加/)).toBeVisible()
})
