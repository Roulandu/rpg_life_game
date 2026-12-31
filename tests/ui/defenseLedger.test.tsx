import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial, type KeyMoment} from '../../src/domain'
import {DefenseLedger} from '../../src/ui/screens/matchday/DefenseLedger'
it('伦敦竞技 71、74 分钟扑救记功，反击被断也保留',()=>{
  const moments=[71,74].map(minute=>{
    const m:KeyMoment={...academyTrial(4,'shield',true),id:'km:defense:rush:retry:lanes:craft:'+minute,kind:'save',minute,roll:0,
      sequence:['seq:1:block','seq:2:throw@50,42,58,54,50']}
    m.duel!.field!.role='GK'
    m.outcome={optionId:m.sequence![1],success:false,goal:false,assist:false,ratingDelta:-.2,coachDelta:0,moraleDelta:0,textZh:'快发被截'}
    return m
  })
  render(<DefenseLedger moments={moments}/>)
  const card=screen.getByLabelText('防守与出球')
  expect(card).toHaveTextContent('扑救成功 2/2')
  expect(card).toHaveTextContent('出球成功 0/2')
  expect(card).toHaveTextContent('71′')
  expect(card).toHaveTextContent('74′')
})


it('逐项列出拦截、解围和防守头球，排除进攻争顶',()=>{
  function play(id:string,kind:KeyMoment['kind'],success:boolean):KeyMoment {
    return {...academyTrial(2,'shield',true),id,kind,sequence:undefined,
      outcome:{optionId:'clear',success,goal:false,assist:false,ratingDelta:.1,coachDelta:0,moraleDelta:0,textZh:''}}
  }
  render(<DefenseLedger moments={[play('km:air:defend:16','headerDuel',false),play('km:air:attack:28','headerDuel',true),
    play('km:defense:close:33','duel',true),play('km:exit:41','clearance',true)]}/>)
  const card=screen.getByLabelText('防守与出球')
  expect(card).toHaveTextContent('回合评分变化')
  expect(card).toHaveTextContent('防空 0/1')
  expect(card).toHaveTextContent('解围 1/1')
  expect(card).toHaveTextContent('拦截 1/1')
  expect(card).toHaveTextContent('全场防守成功 2/3')
})
