import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'
import { exportWorld, importWorld } from '../../src/db'

function rejectField(field: string) {
  const w = readyWorld()
  expect(importWorld(exportWorld(w)).office).not.toHaveProperty(field)
  Reflect.set(w.office!, field, { hidden: true })
  expect(() => importWorld(exportWorld(w))).toThrow(/校验/)
}

it('新生涯往返不保留经营字段 family', () => rejectField('family'))
it('新生涯往返不保留经营字段 romance', () => rejectField('romance'))
