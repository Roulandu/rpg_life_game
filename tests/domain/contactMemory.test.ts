import { it, expect } from 'vitest'
import { contactSchema } from '../../src/domain/contactMemory'

it('人物记忆拒绝无效日期、重要度、过长事实与无限历史', () => {
  const fact = { season: 2026, week: 38, day: 7, weight: 3, text: '兑现约定', kind: '赴约' }
  const row = { name: '联系人', entries: [], facts: [fact], digests: [] }
  expect(contactSchema.safeParse(row).success).toBe(true)
  for (const fields of [{ day: 8 }, { week: 0 }, { weight: 4 }, { text: '字'.repeat(121) }]) {
    expect(contactSchema.safeParse({ ...row, facts: [{ ...fact, ...fields }] }).success).toBe(false)
  }
  expect(contactSchema.safeParse({ ...row, facts: Array(13).fill(fact) }).success).toBe(false)
  expect(contactSchema.safeParse({ ...row, digests: Array(7).fill('摘要') }).success).toBe(false)
})