import {expect,it,vi} from 'vitest'
import {render,screen,fireEvent,within} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {SequenceChoices} from '../../src/ui/screens/matchday/SequenceChoices'

function open(defense=false){
  const m:KeyMoment={...academyTrial(2,defense?'shield':'ice',false),plan:'link',minute:67,
    kind:defense?'save':'throughBall',id:'km:read:lanes:craft:tempo:finish:2',sequence:[]}
  if(defense)m.duel!.field!.role='GK'
  const choose=vi.fn()
  render(<SequenceChoices practice moment={m} acting={false} choose={choose}/>)
  return choose
}

it('点前插、球门和身前空当可换招，出脚前不提交',()=>{
  const choose=open()
  for(const [name,move] of [['点选接应队友','斜线接应'],['点球门起脚','迎球远射'],['点空当突破','带球突破']]){
    const field=within(screen.getByRole('group',{name:'场上选招'}))
    fireEvent.click(field.getByRole('button',{name}))
    const back=screen.getByRole('button',{name:new RegExp('换招.*'+move)})
    fireEvent.click(back)
    expect(choose).not.toHaveBeenCalled()
  }
})
it('门线仅提供出击和封堵，约定入口定位防守',()=>{
  const choose=open(true)
  const field=within(screen.getByRole('group',{name:'场上选招'}))
  expect(field.queryByText(/射门|远射|突破/)).toBeNull()
  expect(field.getByRole('button',{name:'点来球抢断'})).toBeEnabled()
  fireEvent.click(field.getByRole('button',{name:'点门线协防包夹'}))
  expect(screen.getByLabelText('本次战术约定')).toHaveTextContent('符合约定')
  expect(choose).not.toHaveBeenCalled()
})
