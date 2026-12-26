import { expect, it } from 'vitest'
import { newOffice, officeSchema } from '../../src/domain/office'

it('拒绝把“争取首发”和“放话决定比赛”同时写入同次采访', () => {
  const o = newOffice()
  expect(officeSchema.safeParse(o).success).toBe(true)
  o.statement = { club: 'club', expires: 123, bold: true, provocative: true }
  expect(officeSchema.safeParse(o).success).toBe(false)
})