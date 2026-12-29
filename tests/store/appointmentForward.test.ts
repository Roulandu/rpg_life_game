import { beforeEach, expect, it } from 'vitest'
import { careerAction } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { clearStore } from '../fixtures/storeHarness'
import { testOptions } from '../fixtures/career'

beforeEach(clearStore)

it('回归: 快进到约定周及截止日都提醒，重复快进不失约，兑现后可继续', async () => {
  const state = useGameStore.getState
  await state().createCareer(testOptions())
  const w = state().world!
  w.week = 2
  w.day = 7
  const person = Object.values(w.relationships).find(r => r.role === 'agent')!
  careerAction(w, { type: 'visit', id: person.id })
  await state().advanceToNextEvent()
  expect(state().world).toMatchObject({ week: 3, day: 1 })
  expect(state().notice).toContain(person.nameZh)
  state().world!.day = 6
  await state().advanceToNextEvent()
  expect(state().world).toMatchObject({ week: 3, day: 7 })
  const deadline = state().world
  await state().advanceToNextEvent()
  expect(state().world).toBe(deadline)
  expect(state().notice).toContain('赴约')
  expect(state().busy).toBe(false)
  expect(careerAction(deadline!, { type: 'visit', id: person.id })).toContain('兑现')
  expect((await state().advanceToNextEvent())?.days.length).toBeGreaterThan(0)
})
