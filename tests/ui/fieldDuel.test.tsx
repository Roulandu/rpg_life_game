import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {ReadPlay} from '../../src/ui/screens/matchday/ReadPlay'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'
import {academyTrial,type KeyMoment} from '../../src/domain'
it('中场回追预览中皮球由对手带到禁区，选抢断时读人封线',()=>{
  const m:KeyMoment={...academyTrial(1,'ice',true),kind:'duel',id:'km:defense:retry:chase:livefoot:lanes:craft:cinema:8'}
  m.duel!.field!.role='MID'
  const v=render(<ReadPlay moment={m}/>)
  expect(screen.getByLabelText('保护本方禁区')).toBeVisible()
  v.rerender(<DuelPitch moment={m} option={{...m.options[0],id:'seq:1:block'}} awake={false} submit={vi.fn()}/>)
  expect(screen.getByText('封住左路')).toBeVisible()
  expect(screen.queryByText(/点亮圈/)).toBeNull()
})
