import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { academyTrial, type KeyMoment } from '../../src/domain'
import { ShotRead, StrikeReplay } from '../../src/ui/screens/matchday/ShotRead'
import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('已侧扑时切换出脚提示，回放定格出脚位置和力度', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const m = { ...academyTrial(2, 'burst', false), id:'km:read:9' }
  render(<ShotRead moment={m} id="seq:2:shoot" awake={false} submit={vi.fn()}/>)
  fireEvent.change(screen.getByLabelText('出脚时机'), {target:{value:'90'}})
  expect(screen.getByText(/现在出脚/)).toBeVisible()
  expect(screen.queryByText('等他先动')).toBeNull()
  render(<StrikeReplay moment={m} id="seq:2:shoot@39,16,77,90,50" success={false}/>)
  expect(screen.getByText(/出脚瞬间.*扑向.*左角.*力度 77/)).toBeVisible()
})

it('第二步封左补救不再把第一步晚到的封右当成本次操作', () => {
  const m: KeyMoment = { ...academyTrial(2, 'shield', true), kind: 'duel', id:'km:defense:1' }
  m.duel!.field!.role = 'DEF'
  m.sequence = ['seq:1:block@70,57,65,100,50','seq:2:recover@30,57,65,55,50']
  render(<DuelReplay moment={m}/>)
  expect(screen.queryByText('封住右侧')).toBeNull()
  expect(screen.getByText(/第 2 步.*左/)).toBeVisible()
})
