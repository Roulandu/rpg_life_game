import {it,expect} from 'vitest'
import {screen,render} from '@testing-library/react'
import {TrialHeader,TrialFinale} from '../../src/ui/screens/create/TrialFinale'
import {academyTrial} from '../../src/domain'

it('后卫决选的任务是守住平局，不再用进攻追平的比分',()=>{
  const m=academyTrial(1,'shield',true)
  const v=render(<TrialHeader m={m} rival="对手" done={false}/>)
  expect(screen.getByText(/1 – 1/)).toBeVisible()
  expect(screen.getByText(/守住/)).toBeVisible()
  v.rerender(<TrialHeader m={m} rival="对手" done/>)
  expect(screen.queryByText(/最后十分钟/)).toBeNull()
})
it('最后一球单区回放，保留真实终场比分和球探评价',()=>{
  const m={...academyTrial(0,'burst',false),sequence:['seq:1:arc@39,17']}
  render(<TrialFinale m={m}/>)
  expect(screen.getByText(/终场比分/)).toBeVisible()
  expect(screen.getByText('球探评价')).toBeVisible()
  expect(screen.getByLabelText(/触球回放/)).toBeVisible()
  expect(screen.queryByLabelText('重看入网演绎')).toBeNull()
})
