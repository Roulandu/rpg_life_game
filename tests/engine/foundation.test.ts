import { it } from 'vitest'
import { expectRetiredAction } from '../fixtures/retiredAction'

it('已移除 fund pitch，拒绝执行且世界不变', () => expectRetiredAction('fund', 'pitch'))
it('已移除 fund school，拒绝执行且世界不变', () => expectRetiredAction('fund', 'school'))
it('已移除 fund grant，拒绝执行且世界不变', () => expectRetiredAction('fund', 'grant'))
it('已移除 fund home，拒绝执行且世界不变', () => expectRetiredAction('fund', 'home'))
it('已移除 fund coach，拒绝执行且世界不变', () => expectRetiredAction('fund', 'coach'))
it('已移除 fund care，拒绝执行且世界不变', () => expectRetiredAction('fund', 'care'))
it('已移除 charity，拒绝执行且世界不变', () => expectRetiredAction('charity', ''))
