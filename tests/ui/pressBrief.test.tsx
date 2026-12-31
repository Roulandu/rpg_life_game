import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {generateWorld} from '../../src/world'
import {starterOptions,TEST_NOW} from '../fixtures/career'
import {MatchBrief} from '../../src/ui/screens/dashboard/MatchBrief'

it('双人包夹可提前演练，锁住防线后改为提示撤回方式',()=>{
  const world=generateWorld(starterOptions({position:'CM'}),TEST_NOW)
  world.office!.pitch={club:world.clubId,route:'link',mode:'manual',memories:[],
    trial:{path:['seq:1:split'],line:'传球',success:true,scored:false}}
  const before=JSON.stringify(world)
  render(<MatchBrief world={world} reason="开赛"/>)
  fireEvent.click(screen.getByText(/演练约定/))
  fireEvent.click(screen.getByText('加练双人封锁'))
  expect(screen.getByLabelText('双人封锁出球时机')).toBeVisible()
  fireEvent.pointerDown(screen.getByLabelText('送向左路'))
  expect(screen.getByLabelText('双人封锁出球时机')).toHaveTextContent('上滑取消')
  fireEvent.pointerCancel(screen.getByLabelText('送向左路'))
  fireEvent.click(screen.getByText('回到单人防守'))
  expect(screen.queryByLabelText('双人封锁出球时机')).toBeNull()
  expect(JSON.stringify(world)).toBe(before)
})
