import { describe, expect, it } from 'vitest'
import { isBudgetExhausted } from '../../src/llm/cost'

describe('X04 费用预算判定', () => {
  it('未设预算永不封顶', () => {
    expect(isBudgetExhausted(undefined, { calls: 99, promptTokens: 0, completionTokens: 0, costUsd: 999 })).toBe(false)
    expect(isBudgetExhausted(0, undefined)).toBe(false)
  })

  it('累计花费达到预算即封顶', () => {
    const usage = { calls: 1, promptTokens: 0, completionTokens: 0, costUsd: 0.5 }
    expect(isBudgetExhausted(0.5, usage)).toBe(true)
    expect(isBudgetExhausted(0.49, usage)).toBe(true)
    expect(isBudgetExhausted(0.51, usage)).toBe(false)
  })

  it('无用量记录时不封顶', () => {
    expect(isBudgetExhausted(1, undefined)).toBe(false)
  })
})
