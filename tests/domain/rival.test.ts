import { expect, it } from 'vitest'
import { officeSchema } from '../../src/domain/office'
import { readyWorld } from '../fixtures/matchday'

it('宿敌战绩不能为负，普通相遇记录最多十二条', () => {
  const w = readyWorld()
  const rival = w.office!.rival
  expect(officeSchema.safeParse({ ...w.office, rival: { ...rival, wins: -1 } }).success).toBe(false)
  expect(officeSchema.safeParse({ ...w.office, rival: { ...rival, meetings: Array(13).fill('赛后') } }).success).toBe(false)
})
