import { beforeEach, expect, it, vi } from 'vitest'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'
import { useGameStore } from '../../src/store/gameStore'
import { saveWorld, summarizeWorld } from '../../src/db'

vi.mock('../../src/db', async original => ({
  ...await original<typeof import('../../src/db')>(),
  saveWorld: vi.fn(),
}))

beforeEach(clearStore)

it('回归: 延迟保存的回执不会把活动存档切回旧生涯', async () => {
  const w = readyWorld()
  const game = useGameStore
  game.setState({ world: w, saveId: 'first' })
  let finish!: () => void
  vi.mocked(saveWorld).mockImplementationOnce(async () => {
    await new Promise<void>(resolve => { finish = resolve })
    return summarizeWorld(w, 'first')
  })
  const saving = game.getState().advanceDay()
  const other = readyWorld(121)
  game.setState({ world: other, saveId: 'second' })
  finish()
  await saving
  expect(game.getState().saveId).toBe('second')
  expect(game.getState().world).toBe(other)
})
