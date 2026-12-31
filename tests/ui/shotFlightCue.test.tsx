import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {KickCloseup} from '../../src/ui/screens/matchday/KickCloseup'

it('门将视角从触球起可见球从脚下飞向门前，后卫仍在地面逼抢',()=>{
  const scene=(flight:number,defense=false)=><KickCloseup turn={1} direction={-1} blind defense={defense} flight={flight} hit/>
  const v=render(scene(0))
  const ball=()=>screen.getByLabelText('射向球门的来球')
  const start=ball().getAttribute('transform')
  v.rerender(scene(.5))
  expect(ball().getAttribute('transform')).not.toBe(start)
  expect(screen.getByLabelText('球速拖影')).toBeInTheDocument()
  v.rerender(scene(1,true))
  expect(screen.queryByLabelText('球速拖影')).toBeNull()
})
