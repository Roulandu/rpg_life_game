import {afterEach,expect,it} from 'vitest'
import {cleanup,render,screen} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {CutIn} from '../../src/ui/screens/matchday/CutIn'
import {VideoRoom} from '../../src/ui/screens/dashboard/VideoRoom'
import {playToKeyMoments} from '../fixtures/matchday'

afterEach(cleanup)
it.each(['assist','goal','save','duel'] as const)('关键镜头对应本人实际结果 %s',tag=>{
  const moment:KeyMoment={...academyTrial(2,'shield',true),kind:tag==='save'||tag==='duel'?tag:'bigChance',
    outcome:{success:true,assist:tag==='assist',goal:tag==='goal',textZh:'',ratingDelta:0,optionId:'x',coachDelta:0,moraleDelta:0}}
  render(<CutIn moment={moment}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene',tag)
})

it('签约录像无需展开，教练与队友有各自的对话头像',()=>{
  const {world:w}=playToKeyMoments()
  w.office!.pitch={mode:'manual',memories:[],tier:'town',partner:Object.keys(w.players).find(id=>id!==w.playerId),
    trial:{path:['seq:2:shoot@39,16,77,90,50'],success:true,scored:true,line:'右脚破门'}}
  render(<VideoRoom world={w}/>)
  expect(screen.getByLabelText('触球回放')).toBeVisible()
  expect(screen.getByLabelText('教练特写')).toBeVisible()
  expect(screen.getByLabelText('搭档特写')).toBeVisible()
})
