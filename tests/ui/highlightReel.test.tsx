import {it,expect,vi} from 'vitest'
import {fireEvent,render,screen,within} from '@testing-library/react'
import {MatchReview} from '../../src/ui/screens/matchday/MatchReview'
import {playToKeyMoments} from '../fixtures/matchday'
import {act} from 'react'

function game(played=true,directed=true) {
  const {world,report:r}=playToKeyMoments()
  const [a,b]=r.keyMoments!
  const ball='seq:1:split@76,42,58,54,50'
  Object.assign(a,{minute:81,id:'km:lanes:craft:finish:wing:21',directed,sequence:[ball],
    outcome:{success:true,assist:false,goal:false,optionId:ball,textZh:'传到右路，门将扑出。'}})
  Object.assign(b,{minute:86,directed,sequence:undefined,
    outcome:{success:true,assist:true,goal:false,optionId:'pass',textZh:'横传门前，队友破门。'}})
  Object.assign(r,{status:'final',userPlayed:played,keyMoments:[b,a]})
  const snapshot=JSON.stringify(r)
  render(<MatchReview world={world} match={r} club={world.clubs[world.clubId]}/>)
  return ()=>expect(JSON.stringify(r)).toBe(snapshot)
}

it('按时间点开两次处理，区分传到和助攻，关闭回到原比赛',()=>{
  const unchanged=game()
  const list=within(screen.getByRole('group',{name:'我的比赛集锦'}))
  const clips=list.getAllByRole('button')
  expect(clips.map(c=>c.textContent)).toEqual([expect.stringMatching(/81′.*传到/),expect.stringMatching(/86′.*助攻/)])
  fireEvent.click(clips[1])
  const lens=within(screen.getByRole('dialog',{name:'个人回放'}))
  expect(lens.getByText(/横传门前，队友破门/)).toBeVisible()
  fireEvent.click(lens.getByRole('button',{name:'上一球'}))
  expect(lens.getByText(/传到右路，门将扑出/)).toBeVisible()
  fireEvent.click(lens.getByRole('button',{name:'重播本球'}))
  fireEvent.keyDown(document,{key:'Escape'})
  expect(screen.queryByRole('dialog',{name:'个人回放'})).toBeNull()
  unchanged()
})
it('连播从选中球开始，最后一球停下',()=>{
  game()
  vi.useFakeTimers()
  try{
    fireEvent.click(screen.getByRole('button',{name:/回看 81′/}))
    fireEvent.click(screen.getByRole('button',{name:'连续播放'}))
    act(()=>vi.advanceTimersByTime(5200))
    expect(within(screen.getByRole('dialog')).getByText(/横传门前，队友破门/)).toBeVisible()
    expect(screen.getByRole('button',{name:'连续播放'})).toBeVisible()
  }finally{vi.useRealTimers()}
})
it.each([[false,true],[true,false]])('缺席或自动处理时不冒充个人操作 %s %s',(played,directed)=>{
  game(played,directed)
  expect(screen.queryByRole('group',{name:'我的比赛集锦'})).toBeNull()
})
