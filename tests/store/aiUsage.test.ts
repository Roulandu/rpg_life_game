import { beforeEach, expect, it, vi } from 'vitest'
import { loadWorld } from '../../src/db'
import { callStructuredTool } from '../../src/llm/client'
import { narrateTurn } from '../../src/store/aiActions'
import { useGameStore } from '../../src/store/gameStore'
import { testOptions } from '../fixtures/career'
import { clearStore } from '../fixtures/storeHarness'

vi.mock('../../src/platform/keyStore', async importActual => ({
  ...await importActual<typeof import('../../src/platform/keyStore')>(),
  getLoadedApiKey: () => 'test-key',
}))
vi.mock('../../src/llm/client', async importActual => ({
  ...await importActual<typeof import('../../src/llm/client')>(),
  callStructuredTool: vi.fn(),
}))

const call = vi.mocked(callStructuredTool)
const state = useGameStore.getState
const invalid = {
  model: 'gpt-4.1-mini', text: '', input: {},
  usage: { promptTokens: 1000, completionTokens: 500 },
}
const second = {
  model: 'gpt-4.1', text: '', input: { replyZh: '听你的。', actionId: 'none' },
  usage: { promptTokens: 500, completionTokens: 100 },
}

beforeEach(async () => {
  call.mockReset()
  await clearStore()
  await state().createCareer(testOptions())
  await state().updateSettings({ aiMode: 'llm', narrativeDensity: 'standard' })
})

async function narrate() {
  const world = state().world!
  await narrateTurn(useGameStore.setState, state, {
    world, match: null, event: null, live: false, seasonTransition: null,
    seasonPlayed: world.season, weekPlayed: world.week,
  })
}

it('回归: 对话校验重试按每次响应模型计费并保存', async () => {
  call.mockResolvedValueOnce(invalid).mockResolvedValueOnce(second)
  await state().sendChat('聊聊训练')
  expect(state().world?.aiChat?.at(-1)?.text).toBe('听你的。')
  const saved = await loadWorld(state().saveId!)
  expect(saved?.aiUsage).toEqual({ calls: 2, promptTokens: 1500, completionTokens: 600, costUsd: 0.003 })
})

it('回归: 周叙事两次校验失败仅记用量，保留模板', async () => {
  call.mockResolvedValue(invalid)
  await narrate()
  expect(state().aiError).toContain('模板')
  expect(state().world?.aiNarrative).toBeFalsy()
  expect((await loadWorld(state().saveId!))?.aiUsage).toEqual({
    calls: 2, promptTokens: 2000, completionTokens: 1000, costUsd: 0.0024,
  })
})

it('回归: 对话第二次请求断网仍保留首次可计量响应', async () => {
  call.mockResolvedValueOnce(invalid).mockRejectedValueOnce(new Error('断网'))
  await state().sendChat('本周计划')
  expect(state().world?.aiUsage?.calls).toBe(1)
  expect(state().aiError).toContain('断网')
})

it('周叙事首次成功只记一次，跨档的迟到响应不写入新生涯', async () => {
  call.mockResolvedValueOnce({ ...second, input: { headlineZh: '训练', narrativeZh: '微风。' } })
  await narrate()
  expect(state().world?.aiUsage?.calls).toBe(1)
  let resolve!: (value: typeof second) => void
  call.mockReturnValueOnce(new Promise<typeof second>(done => { resolve = done }))
  const pending = state().sendChat('再聊聊')
  await state().createCareer(testOptions({ seed: 303 }))
  resolve(second)
  await pending
  expect(state().world?.aiUsage?.calls ?? 0).toBe(0)
})