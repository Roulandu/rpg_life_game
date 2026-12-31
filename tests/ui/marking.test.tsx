import {expect,it,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'
import {academyTrial,type KeyMoment} from '../../src/domain'
it('侧身卡位逐步跟住线路，键盘微调五次再交出真实站位',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:retry:track:wing:4',kind:'duel'}
  m.duel!.field!.role='DEF'
  const submit=vi.fn()
  render(<DuelPitch moment={m} option={{...m.options[0],id:'kick:1:jockey'}} awake={false} submit={submit}/>)
  expect(screen.getByLabelText('内线跟防')).toBeVisible()
  for(const x of [55,60,65,70,80]){
    expect(submit).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('slider',{name:'横移站位'}),{target:{value:x}})
    fireEvent.click(screen.getByRole('button',{name:/跟住这一步|封住内线/}))
  }
  expect(submit).toHaveBeenCalledWith('kick:1:jockey@55,60,65,70,80')
})
