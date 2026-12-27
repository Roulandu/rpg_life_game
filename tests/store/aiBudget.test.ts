import { beforeEach, expect, it, vi } from 'vitest'
import { loadWorld } from '../../src/db'
import { callStructuredTool } from '../../src/llm/client'
import { narrateCurrent, state } from '../fixtures/aiStore'
import { clearStore } from '../fixtures/storeHarness'
import { testOptions } from '../fixtures/career'

vi.mock('../../src/llm/client', async i => (await import('../fixtures/aiMocks')).clientMock(await i()))
vi.mock('../../src/platform/keyStore', async i => (await import('../fixtures/aiMocks')).keyStoreMock(await i()))

const call = vi.mocked(callStructuredTool)
const okWeek = {
  model: 'gpt-4.1-mini', text: '',
  input: { headlineZh: '训练', narrativeZh: '海风。' },
  usage: { promptTokens: 1000, completionTokens: 500 },
}

async function startWithUsage(costUsd: number) {
  await clearStore()
  await state().createCareer(testOptions())
  await state().updateSettings({
    aiMode: 'llm', narrativeDensity: 'standard', streamNarrative: true, aiBudgetUsd: 0.001,
  })
  const world = state().world!
  world.aiUsage = { calls: 1, promptTokens: 1000, completionTokens: 500, costUsd }
}

beforeEach(() => call.mockReset())

it('回归: 周报费用到预算上限改用离线模板，不再请求模型', async () => {
  await startWithUsage(0.002)
  await state().saveNow()
  await narrateCurrent()
  expect(call).not.toHaveBeenCalled()
  expect(state().aiError).toContain('预算')
  expect(state().world?.aiNarrative).toBeFalsy()
  expect((await loadWorld(state().saveId!))?.aiUsage?.costUsd).toBeCloseTo(0.002, 9)
})

it('回归: 对话费用到预算上限改用离线模板，不再请求模型', async () => {
  await startWithUsage(0.002)
  await state().sendChat('聊聊')
  expect(call).not.toHaveBeenCalled()
  expect(state().aiError).toContain('预算')
})

it('预算未用满时照常请求模型', async () => {
  await startWithUsage(0.0005)
  call.mockResolvedValueOnce(okWeek)
  await narrateCurrent()
  expect(call).toHaveBeenCalledTimes(1)
  expect(state().world?.aiNarrative?.body).toBe('海风。')
})

it('预算流式周报：设置透传 stream 开关与增量回调', async () => {
  await startWithUsage(0)
  call.mockImplementationOnce(async options => {
    options.onText?.('海')
    expect(state().aiStreamText).toBe('海')
    options.onText?.('海风。')
    expect(state().aiStreamText).toBe('海风。')
    return okWeek
  })
  await narrateCurrent()
  const options = call.mock.calls[0]![0]
  expect(options.stream).toBe(true)
  expect(state().world?.aiNarrative?.body).toBe('海风。')
  expect(state().aiStreamText).toBeNull()
  const saved = await loadWorld(state().saveId!)
  expect(saved?.settings.streamNarrative).toBe(true)
  expect(saved?.settings.aiBudgetUsd).toBe(0.001)
})

it('取消流式周报：本地模板保留，迟到结果不落账', async () => {
  await startWithUsage(0)
  let release!: (value: typeof okWeek) => void
  call.mockImplementationOnce(async options => {
    options.onText?.('海')
    return new Promise(resolve => { release = resolve })
  })
  const pending = narrateCurrent()
  await vi.waitFor(() => expect(state().aiStreamText).toBe('海'))
  state().cancelAi()
  expect(state().aiBusy).toBe(false)
  expect(state().aiStreamText).toBeNull()
  expect(state().aiError).toContain('取消')
  release(okWeek)
  await pending
  expect(state().world?.aiNarrative).toBeFalsy()
  expect(state().world?.aiUsage?.calls ?? 0).toBe(1)
})
