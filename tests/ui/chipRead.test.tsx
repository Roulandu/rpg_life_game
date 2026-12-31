import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {ShotRead,StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial,keeperPose} from '../../src/domain'
const moment={...academyTrial(2,'ice',false),id:'km:read:penalty:wing:cinema:chase:4'}
const id='kick:1:panenka'
it('选择中路后，实时显示门将是否离开中路',()=>{
  render(<ShotRead moment={moment} awake={false} id={id} submit={vi.fn()}/>)
  fireEvent.click(screen.getByText('挑向中路'))
  expect(screen.getByLabelText('勺子点球时机')).toHaveTextContent(/守住中路|正在侧移|中路已空/)
})
it.each([5,47,91])('回看时姿势与出脚时机一致 %s',t=>{
  render(<StrikeReplay moment={moment} id={id+'@50,16,52,'+t+',50'} success={t===91}/>)
  const pose=keeperPose(moment,t)
  expect(screen.getByLabelText('勺子点球时机')).toHaveAttribute('data-open',String(pose.t>=.62))
  expect(screen.getByLabelText('勺子点球时机')).toHaveTextContent('出脚第 '+t+' 格')
})
