import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'

function absent(key: string) {
  const w = readyWorld()
  expect(w.office).not.toHaveProperty(key)
  expect(w.office?.heritage?.ancestors).toEqual([])
}

it('初始职业档案不生成 foundation', () => absent('foundation'))
it('初始职业档案不生成 founder', () => absent('founder'))
it('初始职业档案不生成 graduates', () => absent('graduates'))
