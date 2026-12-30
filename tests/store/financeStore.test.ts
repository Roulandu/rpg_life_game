import { saveWorldMock } from '../fixtures/liveStore'
import { beforeEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store/gameStore'
import { testOptions } from '../fixtures/career'
import { resetStore } from '../fixtures/storeHarness'

beforeEach(() => resetStore(saveWorldMock, true))

function absentAction(key: string) {
  expect(useGameStore.getState()).not.toHaveProperty(key)
}

it('状态管理没有 investMoney 入口', () => absentAction('investMoney'))
it('状态管理没有 redeemInvestment 入口', () => absentAction('redeemInvestment'))

async function rejectSave(type: string) {
  await useGameStore.getState().createCareer(testOptions())
  const before = useGameStore.getState().world
  saveWorldMock.mockClear()
  await useGameStore.getState().actOnCareer({ type, id: 'pitch' } as never)
  expect(saveWorldMock).not.toHaveBeenCalled()
  expect(useGameStore.getState().world).toBe(before)
}

it('废弃动作 buyCar 不触发保存', () => rejectSave('buyCar'))
it('废弃动作 fund 不触发保存', () => rejectSave('fund'))
it('废弃动作 familyLife 不触发保存', () => rejectSave('familyLife'))
it('废弃动作 fame 不触发保存', () => rejectSave('fame'))
it('废弃动作 shoot 不触发保存', () => rejectSave('shoot'))
it('废弃动作 charity 不触发保存', () => rejectSave('charity'))
