import { it } from 'vitest'
import { expectRetiredAction } from '../fixtures/retiredAction'

it('已移除 buyAsset car，拒绝执行且世界不变', () => expectRetiredAction('buyAsset', 'car'))
it('已移除 buyAsset apartment，拒绝执行且世界不变', () => expectRetiredAction('buyAsset', 'apartment'))
it('已移除 sellAsset car，拒绝执行且世界不变', () => expectRetiredAction('sellAsset', 'car'))
it('已移除 sellAsset apartment，拒绝执行且世界不变', () => expectRetiredAction('sellAsset', 'apartment'))
it('已移除 buyCar，拒绝执行且世界不变', () => expectRetiredAction('buyCar', ''))
it('已移除 sellCar，拒绝执行且世界不变', () => expectRetiredAction('sellCar', ''))
