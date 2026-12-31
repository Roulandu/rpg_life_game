import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {CutIn} from '../../src/ui/screens/matchday/CutIn'
import {academyTrial,type KeyMoment,type MatchGoal} from '../../src/domain'

function setup(){
  const {report:r}=playToKeyMoments()
  const side=r.lineups!.home.some(p=>p.isUser)?'home':'away'
  const g:MatchGoal={scorerId:'p',scorerName:'林远',minute:15,isUser:true,side}
  Object.assign(r,{userPlayed:true,userStarted:true,userMinutes:90,goals:[g],events:[]})
  return {r,g}
}

it.each([['attack','高空抢点',/抢点/],['defend','头球解围',/解围/]] as const)(
  '领先时角球方向对应真实任务 %s',(end,tag,call)=>{
    const {r}=setup()
    const moment:KeyMoment={...academyTrial(0,'ice',false),kind:'headerDuel',id:'km:air:'+end+':km:read:72',minute:72}
    render(<CutIn moment={moment} match={r}/>)
    expect(screen.getByLabelText('场边回应')).toHaveTextContent(call)
    expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene',tag)
  })

it('同队和未来进球不计入当下两球后的点球机会',()=>{
  const {r,g}=setup()
  const m:KeyMoment={...academyTrial(0,'ice',false),kind:'penalty',minute:80}
  r.goals.push({...g,minute:64,isUser:false,scorerId:'q'},{...g,minute:87})
  const v=render(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','点球点')
  expect(screen.getByLabelText('场边回应')).not.toHaveTextContent('帽子戏法')
  r.goals.push({...g,minute:68})
  v.rerender(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('场边回应')).toHaveTextContent('帽子戏法')
})

it('反抢和下一步反击用不同的分镜',()=>{
  const {r}=setup()
  const m={...academyTrial(0,'burst',false),sequence:['seq:1:dribble@1,1']}
  const v=render(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','反抢')
  const g=academyTrial(1,'shield',true)
  g.kind='save'
  g.duel!.field!.role='GK'
  v.rerender(<CutIn moment={{...g,sequence:['seq:1:block'],roll:0}} match={r}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','扑救后出球')
})
