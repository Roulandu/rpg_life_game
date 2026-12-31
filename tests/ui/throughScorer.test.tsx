import {it,expect,vi,afterEach} from 'vitest'
import {render,screen} from '@testing-library/react'
import {pairedRunners} from '../fixtures/runners'
import {DuelReplay} from '../../src/ui/screens/matchday/DuelReplay'
import {useGameStore} from '../../src/store'

const initial=useGameStore.getState()
afterEach(()=>{vi.unstubAllGlobals();useGameStore.setState(initial,true)})

it('反击点中搭档后接上真实射门，重看旧档以已记入的进球人为准',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  const {w,r,side,a,b}=pairedRunners()
  const m=r.keyMoments![0]
  Object.assign(m,{minute:79,kind:'counterAttack',sequence:[],options:[{id:'through',assistOnSuccess:true}],
    outcome:{optionId:'through@29,42',success:true,assist:true}})
  r.goals=[{minute:79,side,scorerId:a.id,scorerName:a.name,assistId:w.playerId,isUser:false,isUserAssist:true,fromKeyMoment:true}]
  useGameStore.setState({world:w})
  const view=render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('队友接球射门')).toHaveTextContent(a.nameZh??a.name)
  view.unmount()
  Object.assign(r.goals[0],{scorerId:b.id,scorerName:b.name})
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('队友接球射门')).toHaveTextContent(b.nameZh??b.name)
})
