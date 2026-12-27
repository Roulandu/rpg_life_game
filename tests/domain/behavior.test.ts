import { expect, it } from 'vitest'
import { newOffice } from '../../src/domain/office'

it('每份新档有八条独立且未激活的行为记录', () => {
  const a = newOffice().behavior
  const b = newOffice().behavior
  expect(a).toBeDefined()
  expect(Object.values(a!.points)).toEqual(Array(8).fill(0))
  a!.points.late = 6
  expect(b!.points.late).toBe(0)
})
