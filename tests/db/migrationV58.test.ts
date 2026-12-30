import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'
import { exportWorld, importWorld } from '../../src/db'

it.each(['foundation', 'carValue'])('新生涯往返不保留经营字段 %s', field => {
  const w = readyWorld()
  expect(importWorld(exportWorld(w)).office).not.toHaveProperty(field)
  Reflect.set(w.office!, field, { hidden: true })
  expect(() => importWorld(exportWorld(w))).toThrow(/校验/)
})
