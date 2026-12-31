import {expect,it} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {CutIn} from '../../src/ui/screens/matchday/CutIn'
import {userEntryMinuteOf,type MatchGoal} from '../../src/domain'

function game(away=false) {
  const {report:r}=playToKeyMoments()
  if(Boolean(r.lineups!.home.find(p=>p.isUser))===away){
    const {home,away:a}=r.lineups!
    r.lineups={home:a,away:home}
  }
  Object.assign(r,{userPlayed:true,userMinutes:90,userStarted:true,goals:[]})
  const m=r.keyMoments![0]
  m.minute=84
  m.sequence=undefined
  m.directed=true
  m.kind='bigChance'
  m.outcome={goal:true,assist:false,success:true,optionId:'shoot',textZh:'',coachDelta:1,moraleDelta:1,ratingDelta:.5}
  const goal:MatchGoal={side:away?'away':'home',minute:84,isUser:true,fromKeyMoment:true,scorerId:'a',scorerName:'林远'}
  r.goals.push(goal)
  return {r,m,goal}
}
it.each([true,false])('绝平镜头只看本回合之前的比分，主客场一致 %s',away=>{
  const {r,m}=game(away)
  const other={side:away?'home' as const:'away' as const,scorerName:'对手',scorerId:'b'}
  r.goals.push({...other,minute:41},{...other,minute:90})
  render(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('场边回应')).toHaveTextContent('扳平')
  expect(screen.getByLabelText('场边回应')).not.toHaveTextContent(/绝平|赢了/)
})
it('先落后再反超时，助攻者和最后触球人分开表述',()=>{
  const {r,m,goal}=game()
  Object.assign(m.outcome!,{goal:false,assist:true})
  Object.assign(goal,{isUser:false,isUserAssist:true,scorerName:'安东尼'})
  r.goals.push({...goal,minute:10,side:'away',isUserAssist:false},{...goal,minute:45,isUserAssist:false})
  render(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('场边回应')).toHaveTextContent(/安东尼.*反超/)
  expect(screen.getByText(/助攻！/)).toBeVisible()
})
it('无本人计分记录或未上场，不能把别人的球算进来',()=>{
  const {r,m,goal}=game()
  goal.isUser=false
  const v=render(<CutIn moment={m} match={r}/>)
  expect(screen.queryByLabelText('场边回应')).toBeNull()
  goal.isUser=true
  r.userStarted=false
  r.userMinutes=3
  expect(userEntryMinuteOf(r)).toBeGreaterThan(m.minute)
  v.rerender(<CutIn moment={m} match={r}/>)
  expect(screen.queryByLabelText('场边回应')).toBeNull()
})
it('补位挡住一次险情和失球反应不同',()=>{
  const {r,m}=game()
  m.kind='duel'
  m.id='km:defense:track:line:craft:tempo:84'
  m.outcome!.goal=false
  r.goals[0].minute=22
  const v=render(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('场边回应')).toHaveTextContent('领先')
  r.goals.push({minute:84,side:'away',scorerId:'b',scorerName:'对手'})
  m.outcome!.success=false
  v.rerender(<CutIn moment={m} match={r}/>)
  expect(screen.getByLabelText('场边回应')).toHaveTextContent('追平')
})
