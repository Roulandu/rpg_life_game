import type { AiChatMessage, WorldState } from '../domain'
import { applyChatActionProposal } from '../engine'
import type { TurnResult } from '../engine'
import type { LlmUsage } from '../llm'
import { resolveChatAction } from '../llm'
import {
  accumulateUsage,
  applyWeekNarrative,
  generateChatReply,
  narrateWeek,
} from '../llm'
import { budgetHit, interruptTask, startTask } from './aiTask'
import { sanitizeText } from '../llm'
import { describeLlmError } from '../llm'
import { getLoadedApiKey } from '../platform'
import { persist } from './helpers'
import type { StoreGet, StoreSet } from './types'

type ChatReply = Awaited<ReturnType<typeof generateChatReply>>

interface NarrationInput {
  world: WorldState
  saveId: string
  apiKey: string
  result: TurnResult
  season: number
  week: number
  taskId: number
  signal?: AbortSignal
}

interface ChatInput {
  world: WorldState
  saveId: string
  text: string
  apiKey: string
  season: number
  week: number
  taskId: number
  signal?: AbortSignal
}

let aiTaskSeq = 0

export function invalidateAi(set: StoreSet): void {
  aiTaskSeq++
  interruptTask()
  set({ aiBusy: false, aiError: null, aiStreamText: null })
}

/** 玩家主动终止当前 AI 任务：中断请求、丢弃迟到结果，保留本地模板。 */
export function cancelAi(set: StoreSet, get: StoreGet): void {
  if (!get().aiBusy) return
  invalidateAi(set)
  set({ aiError: 'AI 生成已取消，本周保留本地模板叙事。' })
}

function buildUserMessage(
  world: WorldState,
  text: string,
  season: number,
  week: number,
  now: string,
): AiChatMessage {
  return {
    id: `chat-${season}-${week}-${world.aiChat?.length ?? 0}-u`,
    role: 'user',
    text,
    season,
    week,
    createdAt: now,
  }
}

function buildAssistantMessage(
  world: WorldState,
  reply: ChatReply,
  season: number,
  week: number,
  actionLabel: string | undefined,
): AiChatMessage {
  return {
    id: `chat-${season}-${week}-${world.aiChat?.length ?? 0}-a`,
    role: 'assistant',
    text: reply.text,
    season,
    week,
    actionLabel,
    createdAt: new Date().toISOString(),
  }
}

function appendAssistantReply(
  world: WorldState,
  reply: ChatReply,
  season: number,
  week: number,
): string | undefined {
  const proposal =
    world.season === season && world.week === week ? resolveChatAction(world, reply.actionId) : null
  const actionLabel = proposal ? applyChatActionProposal(world, proposal) : undefined
  world.aiChat = [
    ...(world.aiChat ?? []),
    buildAssistantMessage(world, reply, season, week, actionLabel),
  ].slice(-40)
  return actionLabel
}

function clearBusyIfCurrent(set: StoreSet, taskId: number): void {
  if (aiTaskSeq === taskId) set({ aiBusy: false, aiStreamText: null })
}

function freshWorld(
  get: StoreGet,
  saveId: string,
  season: number,
  week: number,
): WorldState | null {
  const current = get().world
  if (!current || get().saveId !== saveId || current.season !== season || current.week !== week) {
    return null
  }
  return current
}

function currentSaveWorld(get: StoreGet, saveId: string): WorldState | null {
  const current = get().world
  if (!current || get().saveId !== saveId) return null
  return current
}

function shouldNarrate(world: WorldState): boolean {
  return world.settings.aiMode === 'llm' && world.settings.narrativeDensity !== 'off'
}

async function commitAiWorld(
  set: StoreSet,
  get: StoreGet,
  taskId: number,
  world: WorldState,
  saveId: string,
): Promise<void> {
  world.updatedAt = new Date().toISOString()
  if (aiTaskSeq !== taskId || get().saveId !== saveId) return
  set({ world, aiBusy: false, aiStreamText: null })
  const result = await persist(world, saveId)
  if (aiTaskSeq !== taskId || get().saveId !== saveId) return
  if (result.ok) {
    await get().refreshSaves()
    return
  }
  set({ error: `保存失败：${result.error}` })
}

function trackUsage() {
  const attempts: { model: string | null; usage: LlmUsage }[] = []
  return {
    onUsage: (model: string | null, usage: LlmUsage) => attempts.push({ model, usage }),
    apply(world: WorldState) {
      for (const { model, usage } of attempts.splice(0)) accumulateUsage(world, model, usage)
    },
    async failed(set: StoreSet, get: StoreGet, input: ChatInput | NarrationInput, message: string) {
      if (aiTaskSeq !== input.taskId) return
      const current = currentSaveWorld(get, input.saveId)
      set({ aiBusy: false, aiError: message, aiStreamText: null })
      if (!current || !attempts.length) return
      const next = structuredClone(current)
      this.apply(next)
      await commitAiWorld(set, get, input.taskId, next, input.saveId)
    },
  }
}

async function runNarration(set: StoreSet, get: StoreGet, input: NarrationInput): Promise<void> {
  const meter = trackUsage()
  try {
    const narration = await narrateWeek({
      world: input.world,
      match: input.result.match,
      event: input.result.event,
      seasonPlayed: input.result.seasonPlayed,
      weekPlayed: input.result.weekPlayed,
      apiKey: input.apiKey,
      settings: input.world.settings,
      onUsage: meter.onUsage,
      signal: input.signal,
      onNarrative: partial => {
        if (aiTaskSeq === input.taskId) set({ aiStreamText: partial })
      },
    })
    const current = freshWorld(get, input.saveId, input.season, input.week)
    if (!current) {
      clearBusyIfCurrent(set, input.taskId)
      return
    }
    const next = structuredClone(current)
    applyWeekNarrative(next, input.result.event?.id ?? null, narration)
    meter.apply(next)
    await commitAiWorld(set, get, input.taskId, next, input.saveId)
  } catch (error) {
    if (!freshWorld(get, input.saveId, input.season, input.week)) {
      clearBusyIfCurrent(set, input.taskId)
      return
    }
    await meter.failed(set, get, input, `${describeLlmError(error)} 本周已保留本地模板叙事。`)
  }
}

export async function narrateTurn(
  set: StoreSet,
  get: StoreGet,
  result: TurnResult,
): Promise<void> {
  const world = get().world
  const saveId = get().saveId
  if (!world || !saveId || world !== result.world) return
  if (!shouldNarrate(world)) return
  const apiKey = getLoadedApiKey()
  if (!apiKey) {
    set({ aiError: '还没有保存 API Key，本周使用本地模板叙事。' })
    return
  }
  if (budgetHit(world)) {
    set({ aiError: 'AI 费用已达预算上限，本周改用离线模板叙事。' })
    return
  }
  const season = world.season
  const week = world.week
  const taskId = ++aiTaskSeq
  set({ aiBusy: true, aiError: null })
  await runNarration(set, get, {
    world, saveId, apiKey, result, season, week, taskId, signal: startTask(),
  })
}

async function deliverChatReply(
  set: StoreSet,
  get: StoreGet,
  input: ChatInput,
): Promise<void> {
  const meter = trackUsage()
  try {
    const reply = await generateChatReply({
      world: input.world,
      playerMessage: input.text,
      apiKey: input.apiKey,
      settings: input.world.settings,
      onUsage: meter.onUsage,
      signal: input.signal,
    })
    const current = currentSaveWorld(get, input.saveId)
    if (!current) {
      clearBusyIfCurrent(set, input.taskId)
      return
    }
    const next = structuredClone(current)
    appendAssistantReply(next, reply, input.season, input.week)
    meter.apply(next)
    await commitAiWorld(set, get, input.taskId, next, input.saveId)
  } catch (error) {
    await meter.failed(set, get, input, describeLlmError(error))
  }
}

export async function sendChat(set: StoreSet, get: StoreGet, message: string): Promise<void> {
  const world = get().world
  const saveId = get().saveId
  if (!world || !saveId || get().aiBusy) return
  const text = sanitizeText(message, 400)
  if (!text) {
    set({ aiError: '请输入想说的话。' })
    return
  }
  if (world.settings.aiMode !== 'llm') {
    set({ aiError: 'AI 对话未启用，请先在设置里打开。' })
    return
  }
  const apiKey = getLoadedApiKey()
  if (!apiKey) {
    set({ aiError: '请先在设置里保存 API Key。' })
    return
  }
  if (budgetHit(world)) {
    set({ aiError: 'AI 费用已达预算上限，对话改用离线模板。' })
    return
  }
  const season = world.season
  const week = world.week
  const withUser = structuredClone(world)
  withUser.aiChat = [
    ...(withUser.aiChat ?? []),
    buildUserMessage(world, text, season, week, new Date().toISOString()),
  ].slice(-40)
  const taskId = ++aiTaskSeq
  set({ world: withUser, aiBusy: true, aiError: null, aiStreamText: null })
  await deliverChatReply(set, get, {
    world: withUser, saveId, text, apiKey, season, week, taskId, signal: startTask(),
  })
}
