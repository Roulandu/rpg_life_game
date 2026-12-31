import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {LivePerspective} from '../../src/ui/screens/matchday/MomentScore'
import {worldWithKeyMoments} from './matchdayWorld'

it('替补席不预告换人，真正上场时再亮号码，受伤后不再写在场',()=>{
  const w=worldWithKeyMoments()
  const r=w.lastMatch!
  const lineups=r.lineups!
  const p=[...lineups.home,...lineups.away].find(x=>x.isUser)!
  p.number=24
  Object.assign(r,{userPlayed:true,userStarted:false,userMinutes:16,currentMinute:34,events:[
    {minute:60,type:'sub',text:'换上',isUser:true},{minute:76,type:'injury',text:'换下',isUser:true}]})
  const v=render(<LivePerspective match={r}/>)
  expect(screen.getByLabelText('替补席视角')).not.toHaveTextContent(/60′|伤退/)
  r.currentMinute=60
  v.rerender(<LivePerspective match={r}/>)
  expect(screen.getByLabelText('换人牌')).toHaveTextContent(/24.*60′/)
  r.currentMinute=78
  v.rerender(<LivePerspective match={r}/>)
  expect(screen.getByText(/76′.*伤退/)).toBeVisible()
  expect(screen.queryByLabelText('换人牌')).toBeNull()
})
