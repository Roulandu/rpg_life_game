import { it } from 'vitest'
import { expectRetiredAction } from '../fixtures/retiredAction'

it('已移除 familyLife enable，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'enable'))
it('已移除 familyLife meet，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'meet'))
it('已移除 familyLife date，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'date'))
it('已移除 familyLife marry，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'marry'))
it('已移除 familyLife child，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'child'))
it('已移除 familyLife visit，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'visit'))
it('已移除 familyLife apart，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'apart'))
it('已移除 familyLife move，拒绝执行且世界不变', () => expectRetiredAction('familyLife', 'move'))
