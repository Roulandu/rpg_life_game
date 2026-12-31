import {it,expect,afterEach} from 'vitest'
import {screen} from '@testing-library/react'
import {worldWithKeyMoments} from './matchdayWorld'
import {useGameStore} from '../../src/store'
import {DashboardScreen} from '../../src/ui/screens/DashboardScreen'
import {renderWithRouter} from './renderScreen'
import {resetUiStore} from './resetStore'

afterEach(()=>resetUiStore())
it.each(['recover','bench'] as const)('缺阵的对局保留双方、赛果和当场原因 %s',reaction=>{
  const world=worldWithKeyMoments()
  const r=world.lastMatch!
  Object.assign(r,{status:'final',userPlayed:false,userStarted:false,userMinutes:0,keyMoments:[],liveState:undefined})
  world.office!.pitch={mode:'manual',memories:[{match:r.fixtureId,season:r.season,club:world.clubId,minute:0,line:'',response:'',reaction}]}
  useGameStore.setState({world,hydrated:true})
  renderWithRouter(<DashboardScreen/>)
  const recap=screen.getByLabelText('上场缺阵战报')
  expect(recap).toHaveTextContent(r.homeName)
  expect(recap).toHaveTextContent(r.awayName)
  expect(recap).toHaveTextContent(reaction==='recover'?'因伤未登场':'教练未安排登场')
})
