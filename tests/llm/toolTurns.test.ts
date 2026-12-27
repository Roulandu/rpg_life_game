// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { playDay } from '../../src/engine'
import { generateChatReply, narrateWeek } from '../../src/llm/generate'
import { useGameStore } from '../../src/store/gameStore'
import { readyWorld } from '../fixtures/matchday'
import { clearStore } from '../fixtures/storeHarness'

vi.mock('../../src/platform/keyStore', async original => ({
  ...await original<typeof import('../../src/platform/keyStore')>(), getLoadedApiKey: () => 'test-only',
}))

const server = setupServer()
const baseUrl = 'https://turns.invalid/v1'
const settings = { baseUrl, provider: 'openai', model: 'test', narrativeDensity: 'standard' } as const
const action = { replyZh: '先回家休息。', actionId: 'rest' }
const report = { headlineZh: '周末', narrativeZh: '你带着比赛的记忆回家。' }
const calls: { messages: { role: string; content: unknown; tool_call_id?: string }[]; tools: unknown[] }[] = []

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterAll(() => server.close())
afterEach(() => { server.resetHandlers(); calls.length = 0 })

function open(id: string, name: string, input: unknown) {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(input) } }
}

function serve(next: (index: number) => ReturnType<typeof open>[]) {
  server.use(http.post(baseUrl + '/chat/completions', async ({ request }) => {
    calls.push(JSON.parse(await request.text()))
    return HttpResponse.json({
      choices: [{ message: { tool_calls: next(calls.length) } }],
      usage: { prompt_tokens: 50, completion_tokens: 8 }, model: 'test',
    })
  }))
}

function chat() {
  return { world: readyWorld(42), playerMessage: '给点建议', apiKey: 'fixture', settings }
}

it('查教练、查比赛后只结算最终休息一次，每次都计量', async () => {
  await clearStore()
  const { world } = chat()
  for (let i = 0; i < 7; i++) playDay(world, { autoResolve: true })
  world.players[world.playerId].fitness = 60
  Object.assign(world.settings, settings, { aiMode: 'llm' })
  useGameStore.setState({ world, saveId: 'turns' })
  serve(i => {
    if (i === 1) return [open('q1', 'read_person', { role: 'coach' })]
    if (i === 2) return [open('q2', 'read_match', { detail: 'player' })]
    return [open('final', 'submit_action', action)]
  })
  await useGameStore.getState().sendChat('回顾表现再决定是否休息')
  expect(calls).toHaveLength(3)
  expect(calls[0].tools).toHaveLength(3)
  expect(calls[1].messages.at(-1)).toMatchObject({ role: 'tool', tool_call_id: 'q1' })
  expect(JSON.parse(String(calls[1].messages.at(-1)!.content))).toMatchObject({ role: 'coach' })
  expect(calls[2].tools).toHaveLength(1)
  expect(calls[2].messages.at(-1)?.tool_call_id).toBe('q2')
  expect(JSON.parse(String(calls[2].messages.at(-1)!.content))).toMatchObject({ minutes: world.lastMatch!.userMinutes })
  const result = useGameStore.getState().world!
  expect(result.players[result.playerId].fitness).toBe(64)
  expect(result.aiAction?.actionId).toBe('rest')
  expect(result.aiUsage).toMatchObject({ calls: 3, promptTokens: 150, completionTokens: 24 })
  expect(result.aiChat).toHaveLength(2)
})

it('Anthropic 周报原样关联工具编号，未完赛时无可读赛果，结束后丢弃查询历史', async () => {
  server.use(http.post(baseUrl + '/messages', async ({ request }) => {
    calls.push(JSON.parse(await request.text()))
    const tool = calls.length === 1
      ? { name: 'read_match', input: { detail: 'team' } }
      : { name: 'submit_week', input: report }
    return HttpResponse.json({ content: [{ type: 'tool_use', id: 'read1', ...tool }] })
  }))
  const world = readyWorld(42)
  const original = structuredClone(world)
  const opts = {
    world, event: null, match: null, apiKey: 'test-only', weekPlayed: 1, seasonPlayed: world.season,
    settings: { ...settings, provider: 'anthropic' as const },
  }
  const { narrative } = await narrateWeek(opts)
  expect(narrative.headline).toBe('周末')
  expect(calls[1].messages[1]).toMatchObject({ role: 'assistant', content: [{ type: 'tool_use', id: 'read1' }] })
  expect(calls[1].messages[2]).toMatchObject({
    role: 'user', content: [{ type: 'tool_result', tool_use_id: 'read1', content: '{"available":false}' }],
  })
  await narrateWeek(opts)
  expect(calls[2].messages).toHaveLength(1)
  expect(world).toEqual(original)
})

it.each([
  ['未授权角色', [open('x', 'read_person', { role: 'admin' })]],
  ['越权查询', [open('x', 'read_match', { detail: 'team', file: 'secret' })]],
  ['未知工具', [open('x', 'read_files', {})]],
  ['并行提交', [open('x', 'read_match', { detail: 'team' }), open('y', 'submit_action', action)]],
  ['越权数值', [open('x', 'submit_action', { ...action, effects: [{ delta: 50 }] })]],
] as const)('%s 不能提交行动', async (_, batch) => {
  serve(() => [...batch])
  await expect(generateChatReply(chat())).rejects.toMatchObject({ kind: 'invalid' })
  expect(calls.length).toBeLessThanOrEqual(2)
  expect(calls.every(c => c.messages.length === 2)).toBe(true)
})

it.each([true, false])('重复编号或超出两次查询必须终止，重复编号=%s', async reuse => {
  serve(i => [open(reuse ? 'repeat' : 'q' + i, 'read_person', { role: i === 1 ? 'family' : 'agent' })])
  await expect(generateChatReply(chat())).rejects.toMatchObject({ kind: 'invalid' })
  expect(calls).toHaveLength(reuse ? 2 : 3)
})