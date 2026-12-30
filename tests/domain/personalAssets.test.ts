import { expect, it } from 'vitest'
import { eventTemplateById } from '../../src/domain'

it.each(['lifestyle_purchase', 'fn_car_accident', 'fn_rent_surprise', 'dl_car_ticket'])('不再抽取资产事件 %s', id => {
  expect(eventTemplateById(id)).toBeUndefined()
})
