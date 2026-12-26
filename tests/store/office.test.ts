import { beforeEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store'
import { loadWorld } from '../../src/db'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'

beforeEach(clearStore)

it('生涯选择成功即落盘，失败不成交', async () => {
  useGameStore.setState({ world: readyWorld(), saveId: 'office' })
  const game = useGameStore.getState()
  expect(await game.actOnCareer({ type: 'sponsor' })).toBe(true)
  expect(await game.actOnCareer({ type: 'sponsor' })).toBe(false)
  expect((await loadWorld('office'))?.office?.sponsor).toBeDefined()
})
