import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,sequenceView,controlWindow} from '../../src/domain'
import {ReadTrace} from '../../src/ui/screens/matchday/ReadTrace'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'

it('青训选边时说明综合对抗和专业演练的区别',()=>{
  render(<KeeperRead moment={academyTrial(1,'shield',true)} id="seq:1:block" awake={false} submit={vi.fn()}/>)
  expect(screen.getByText(/青训对抗.*选边.*时机/)).toBeVisible()
})
it('第 20 格断球成功，解释偏早仍赢下这次对抗的事实',()=>{
  const m=academyTrial(1,'shield',true)
  const key='seq:1:block'
  const side=controlWindow(m,key).run==='左'?30:70
  const id=key+'@'+side+',57,65,20,51'
  m.sequence=[id]
  const shot=sequenceView(m)!.last!
  expect(shot.success).toBe(true)
  render(<ReadTrace moment={m} input={id}/>)
  const review=screen.getByLabelText('青训对抗复盘')
  expect(review).toHaveTextContent('提前出脚仍然成功')
  expect(review).toHaveTextContent('防守 59')
  fireEvent.click(screen.getByText('查看本次对抗判定'))
  expect(review).toHaveTextContent('成功率 '+(shot.option.successChance*100).toFixed(1)+'%')
  expect(review).toHaveTextContent('判定值 '+(shot.roll*100).toFixed(1)+'%')
})
