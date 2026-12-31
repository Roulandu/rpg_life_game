import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,channelStep} from '../../src/domain'
import {ChannelDuel} from '../../src/ui/screens/matchday/ChannelDuel'

it('二打一显示本步七号跑动方向，切换后读新一步',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  try {
    const moment={...academyTrial(1,'shield',true),id:'km:defense:track:lanes:craft:cinema:61'}
    render(<ChannelDuel moment={moment} id="seq:1:jockey" awake={false} submit={vi.fn()}/>)
    const line:number[]=[]
    for(let i=0;i<5;i++){
      const {wide}=channelStep(moment,line)
      expect(screen.getByLabelText('本步跑位')).toHaveTextContent(wide?'7 号套边':'7 号内切')
      line.push(wide?75:25)
      fireEvent.click(screen.getByText(wide?'压向边路':'封住内线'))
    }
  }finally{vi.unstubAllGlobals()}
})
