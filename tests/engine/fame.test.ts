import { it } from 'vitest'
import { expectRetiredAction } from '../fixtures/retiredAction'

it('已移除 fame quiet，拒绝执行且世界不变', () => expectRetiredAction('fame', 'quiet'))
it('已移除 fame star，拒绝执行且世界不变', () => expectRetiredAction('fame', 'star'))
it('已移除 fame attend，拒绝执行且世界不变', () => expectRetiredAction('fame', 'attend'))
it('已移除 fame shield，拒绝执行且世界不变', () => expectRetiredAction('fame', 'shield'))
it('已移除 fame help，拒绝执行且世界不变', () => expectRetiredAction('fame', 'help'))
it('已移除 shoot，拒绝执行且世界不变', () => expectRetiredAction('shoot', ''))
it('已移除 brandVisit，拒绝执行且世界不变', () => expectRetiredAction('brandVisit', ''))
it('已移除 renewSponsor，拒绝执行且世界不变', () => expectRetiredAction('renewSponsor', ''))
