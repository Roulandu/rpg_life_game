import {expect,it} from 'vitest'
import {render,screen} from '@testing-library/react'
import {Athlete} from '../../src/ui/screens/matchday/PlayerFigure'
import {Play} from '../../src/ui/screens/matchday/KeeperScenarios'

const player={x:245,y:255,shirt:24,angle:6,stride:.84,kick:0,rival:false}

it('奔跑时肩肘和摆腿连动，支撑脚与蹬地脚交替',()=>{
  const v=render(<svg><Athlete pose={player}/></svg>)
  const side=()=>v.container.querySelector('[data-plant]')?.getAttribute('data-plant')
  expect(side()).toBe('left')
  const before=v.container.querySelector('[data-limb="arm-right"]')?.getAttribute('transform')
  expect(before).toBeTruthy()
  v.rerender(<svg><Athlete pose={{...player,stride:-.84}}/></svg>)
  expect(side()).toBe('right')
  expect(v.container.querySelector('[data-limb="arm-right"]')?.getAttribute('transform')).not.toBe(before)
  expect(screen.getByLabelText('本方 24 号 · 背面')).toHaveTextContent('24')
})
it('传中和单刀均有门将双手及球影，单刀趟球随进度旋转',()=>{
  const v=render(<Play cross side={-1} advance={.3} lean={0}/>)
  expect(v.container.querySelectorAll('[data-mitt]')).toHaveLength(2)
  expect(v.container.querySelector('linearGradient')).toBeTruthy()
  expect(screen.getByLabelText('传中来球')).toBeVisible()
  const roll=()=>v.container.querySelector('[data-spin]')?.getAttribute('transform')
  const t=roll()
  expect(t).toBeTruthy()
  v.rerender(<Play cross={false} side={1} advance={.88} lean={1}/>)
  expect(screen.getByLabelText('单刀来球')).toBeVisible()
  expect(roll()).not.toBe(t)
  expect(v.container.querySelectorAll('[data-mitt]')).toHaveLength(2)
})


it('主场领先时球迷鼓劲，落后时从看台催促，不能总重复祈祷',async()=>{
  const {playToKeyMoments}=await import('../fixtures/matchday')
  const {crowdReaction}=await import('../../src/ui/screens/matchday/ReactionStory')
  const {report:r}=playToKeyMoments()
  const m={...r.keyMoments![0],minute:74,outcome:undefined}
  const home=r.lineups!.home.some(p=>p.isUser)
  Object.assign(r,{userPlayed:true,userMinutes:90,userStarted:true,goals:[{minute:22,side:home?'home':'away'}]})
  expect(crowdReaction(r,m)?.call).toContain('守住')
  r.goals[0].side=home?'away':'home'
  expect(crowdReaction(r,m)?.call).toContain('追')
})
