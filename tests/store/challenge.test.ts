import { beforeEach, expect, it } from 'vitest'
import { loadWorld } from '../../src/db'
import { useGameStore } from '../../src/store/gameStore'
import { clearStore } from '../fixtures/storeHarness'
import { testOptions } from '../fixtures/career'

beforeEach(clearStore)

async function savedStatus(id: string) {
  return (await loadWorld(id))?.office?.challenges?.current?.status
}

it('合同挑战首次落盘、续约即时结算，之后另开普通生涯仍可恢复原挑战', async () => {
  const game = useGameStore.getState()
  await game.createCareer(testOptions({ challenge: 'contract' }))
  const { world, saveId } = useGameStore.getState()
  expect(await savedStatus(saveId!)).toBe('active')
  expect(await game.actOnCareer({ type: 'renew' })).toBe(false)
  const p = world!.players[world!.playerId]
  p.seasonStats.appearances = 3
  expect(await game.actOnCareer({ type: 'renew' })).toBe(true)
  expect(await savedStatus(saveId!)).toBe('won')
  await game.createCareer(testOptions({ seed: 123 }))
  expect(useGameStore.getState().world?.office?.challenges).toEqual({})
  await game.loadGame(saveId!)
  expect(useGameStore.getState().world?.office?.challenges?.current?.status).toBe('won')
})

it('保级开档写入预演赛果，重新读档仍在第 29 周', async () => {
  const game = useGameStore.getState()
  await game.createCareer(testOptions({ seed: 42, challenge: 'rescue' }))
  const w = await loadWorld(useGameStore.getState().saveId!)
  expect(w).toMatchObject({ week: 29, day: 1, clubId: 'club:ENG:1:20' })
  expect(w?.office?.challenges?.current?.progress).toContain('联赛第 19 名')
})
