import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {KickCloseup} from '../../src/ui/screens/matchday/KickCloseup'

it.each([-1,1])('防守最后一步 %s 同时显示方向和触球动作，不提前泄露',direction=>{
  const draw=(hit:boolean)=><KickCloseup blind defense turn={hit?1:.15} hit={hit} direction={direction}/>
  const v=render(draw(false))
  expect(screen.queryByLabelText('脚边变向信号')).toBeNull()
  v.rerender(draw(true))
  expect(screen.getByLabelText('脚边变向信号')).toHaveTextContent(direction<0?'封左':'封右')
})
