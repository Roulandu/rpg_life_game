import {it,expect,vi,afterEach} from 'vitest'
import {screen} from '@testing-library/react'
import {worldWithKeyMoments} from './matchdayWorld'
import {useGameStore} from '../../src/store'
import {DashboardScreen} from '../../src/ui/screens/DashboardScreen'
import {renderWithRouter} from './renderScreen'
import {resetUiStore} from './resetStore'

afterEach(()=>{resetUiStore();vi.unstubAllGlobals()})
it('推进后第一场仍在踢，回到比赛入口，赛程不抢先显示下一周',()=>{
  const world=worldWithKeyMoments()
  const scroll=vi.fn()
  vi.stubGlobal('scrollTo',scroll)
  useGameStore.setState({world,hydrated:true})
  renderWithRouter(<DashboardScreen/>)
  expect(scroll).toHaveBeenCalledWith({top:0,behavior:'instant'})
  expect(screen.getByText('当前比赛')).toBeVisible()
  expect(screen.getByLabelText('正在进行的对阵')).toHaveTextContent(world.lastMatch!.awayName)
})
