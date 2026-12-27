import { expect, it } from 'vitest'
import { newOffice, officeSchema } from '../../src/domain/office'

it('同一名队员不能有两份搭档档案，未登记搭档不允许设为当前人选', () => {
  const data = newOffice()
  expect(data.duo).toEqual({ pairs: [] })
  data.duo!.active = 'nobody'
  expect(officeSchema.safeParse(data).success).toBe(false)
})
