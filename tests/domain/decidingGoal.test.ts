import {it,expect} from 'vitest'
import type {MatchGoal,MatchReport} from '../../src/domain'
import {matchImpact} from '../../src/domain/matchImpact'

it.each(['home','away'] as const)('胜方 %s 连入三球后失一球，第二球决定赛果，首球只打破僵局',side=>{
  const goals=[29,41,54,76].map((minute,i):MatchGoal=>({
    minute,side:i<3?side:side==='home'?'away':'home',scorerId:'p'+i,scorerName:'球员',isUser:i<2,isUserAssist:false
  }))
  const r={goals,userPlayed:true,homeGoals:side==='home'?3:1,awayGoals:side==='away'?3:1,status:'final'} as MatchReport
  expect(matchImpact(r)).toMatchObject({label:'打入制胜球',minute:41})
  goals[1].isUser=false
  expect(matchImpact(r)).toMatchObject({label:'打破僵局',minute:29})
  goals[1].isUserAssist=true
  expect(matchImpact(r)).toMatchObject({label:'助攻制胜',minute:41})
})
