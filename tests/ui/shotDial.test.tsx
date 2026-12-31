import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,keeperPose} from '../../src/domain'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'

afterEach(()=>vi.unstubAllGlobals())

it.each(['shoot','rebound','panenka','lob'])('%s 球旁读到门将动作与可出脚区间',type=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  const moment={...academyTrial(1,'ice',false),id:'km:read:rushline:craft:65'}
  render(<ShotRead moment={moment} id={'seq:2:'+type} submit={vi.fn()} awake={false}/>)
  const dial=screen.getByLabelText('场内出脚时机')
  expect(dial.closest('svg')).toBeTruthy()
  const frames=Array.from({length:101},(_,i)=>i).filter(i=>{
    const pose=keeperPose(moment,i)
    if(type==='lob')return pose.advance>=.4 && pose.advance<=.87
    return type==='panenka'?pose.t>=.62:pose.t>0
  })
  expect(dial).toHaveAttribute('data-window',frames[0]+'–'+frames.at(-1))
  const change=(value:number)=>fireEvent.change(screen.getByLabelText('出脚时机'),{target:{value}})
  change(1)
  expect(dial).toHaveTextContent('等一等')
  change(frames[0])
  expect(dial).toHaveTextContent('现在踢')
})
