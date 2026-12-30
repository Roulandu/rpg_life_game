import { expect } from 'vitest'
import { readyWorld } from './matchday'
import { careerAction } from '../../src/engine'

export function expectRetiredAction(type: string, id: string) {
  const w = readyWorld()
  w.finance.balance = 5000000
  const before = JSON.stringify(w)
  expect(careerAction(w, { type, id } as never)).toBeNull()
  expect(JSON.stringify(w)).toBe(before)
}
