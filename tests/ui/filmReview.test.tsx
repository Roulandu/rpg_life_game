import {it,expect} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {VideoRoom} from '../../src/ui/screens/dashboard/VideoRoom'
import {playToKeyMoments} from '../fixtures/matchday'

function film(path:string[],success:boolean){
  const {world:w}=playToKeyMoments()
  const mate=w.clubs[w.clubId].squadIds.find(id=>id!==w.playerId)
  w.players[w.playerId].position='ST'
  w.office!.pitch={mode:'manual',memories:[],partner:mate,tier:'elite',
    trial:{path,scored:success,success,line:'试训行动'}}
  render(<VideoRoom world={w}/>)
}
it('录像室记得射门被扑之后的补射，逐步查看不修改末脚',()=>{
  film(['seq:1:dribble@27,53','seq:2:shoot@61,20','seq:3:rebound@39,18'],true)
  expect(screen.getByText(/补射.*第二点/)).toBeVisible()
  const shots=screen.getByLabelText('决选动作')
  expect(shots).toHaveTextContent(/突破.*射门.*补射/)
  const shot=screen.getByRole('button',{name:/第 2 步.*射门/})
  fireEvent.click(shot)
  expect(shot).toHaveAttribute('aria-pressed','true')
  expect(screen.getByText(/右侧落点/)).toBeVisible()
})
it('横传被断后补救失败，搭档能回应最初的选择',()=>{
  film(['seq:1:combine@25,42','seq:2:square@24,42','seq:3:press@32,57'],false)
  expect(screen.getByText(/横传.*被断/)).toBeVisible()
  expect(screen.getByText(/反抢.*没/)).toBeVisible()
})
