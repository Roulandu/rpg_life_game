import type { AiNarrative, GameEvent, MatchReport, WorldState } from '../domain'
import { callStructuredTool, type CallToolOptions } from './client'
import { addUsage, estimateCostUsd } from './cost'
import {
  buildChatSystemPrompt,
  buildChatUserPrompt,
  buildWeekSystemPrompt,
  buildWeekUserPrompt,
  maxTokensForDensity,
} from './prompt'
import { MAX_READ_QUERIES, runReadQuery, validateReadArgs, type ReadContext } from './reads'
import { SUBMIT_ACTION_SCHEMA, SUBMIT_WEEK_SCHEMA, sanitizeText, type SubmitWeek } from './schema'
import { READ_TOOLS, SUBMIT_ACTION_TOOL, SUBMIT_WEEK_TOOL } from './tools'
import {
  LlmError,
  type LlmConfig,
  type LlmUsage,
  type StructuredResult,
} from './types'
import type { QueryRuntime } from './turns'
import { actionUsedThisWeek } from './actions'

export interface LlmSettingsLike {
  provider: 'openai' | 'anthropic' | 'custom'
  model: string
  narrativeDensity: 'off' | 'lean' | 'standard' | 'rich'
  streamNarrative?: boolean
  aiBudgetUsd?: number
  baseUrl?: string
  networkMode?: 'auto' | 'direct' | 'native' | 'proxy'
  tokenParam?: 'max_tokens' | 'max_completion_tokens'
  temperature?: number
}

export function configFromSettings(settings: LlmSettingsLike): LlmConfig {
  return {
    provider: settings.provider,
    model: settings.model.trim(),
    baseUrl: settings.baseUrl?.trim() || undefined,
    networkMode: settings.networkMode ?? 'auto',
    tokenParam: settings.tokenParam ?? 'max_tokens',
    temperature: settings.temperature ?? 0.85,
  }
}

export interface WeekNarration {
  narrative: AiNarrative
  mediaPatch?: { id: string; caption: string }
  eventPatch: { templateId: string; title: string; body: string } | null
  usage: LlmUsage
  model: string | null
}

function validateWeek(input: unknown, event: GameEvent | null): SubmitWeek {
  const parsed = SUBMIT_WEEK_SCHEMA.safeParse(input)
  if (!parsed.success) {
    throw new LlmError('invalid', parsed.error.issues[0]?.message ?? '叙事字段不完整')
  }
  if (parsed.data.event && !event) {
    throw new LlmError('invalid', '本周没有引擎事件，不能新增事件')
  }
  if (parsed.data.event && event && parsed.data.event.templateId !== event.templateId) {
    throw new LlmError('invalid', '事件模板与引擎不一致')
  }
  return parsed.data
}

function readQueries(ctx: ReadContext, onUsage?: (model: string | null, usage: LlmUsage) => void): QueryRuntime {
  return {
    tools: READ_TOOLS,
    validate: validateReadArgs,
    run: (name, args) => runReadQuery(name, args, ctx),
    budget: { used: 0 },
    maxPerTask: MAX_READ_QUERIES,
    onUsage,
  }
}

async function structuredAttempt(options: CallToolOptions) {
  try {
    return await callStructuredTool(options)
  } catch (error) {
    if (
      error instanceof LlmError &&
      error.kind === 'invalid' &&
      error.status === undefined &&
      !error.fatal
    ) {
      return null
    }
    throw error
  }
}

async function submitWithValidation<T>(
  options: CallToolOptions,
  parse: (result: StructuredResult) => T,
  retryHint: string,
  onUsage?: (model: string | null, usage: LlmUsage) => void,
): Promise<{ parsed: T; result: StructuredResult }> {
  const baseUser = options.user
  let user = baseUser
  let lastError: unknown = null
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await structuredAttempt({ ...options, user })
    if (!result) {
      user = `${baseUser}\n请按指定工具返回有效 JSON。`
      continue
    }
    onUsage?.(result.model, result.usage)
    try {
      return { parsed: parse(result), result }
    } catch (error) {
      lastError = error
      user = `${baseUser}\n\n上一次输出未通过校验：${
        error instanceof Error ? error.message : '格式错误'
      }。${retryHint}`
    }
  }
  throw lastError instanceof LlmError ? lastError : new LlmError('invalid', '输出未通过校验')
}

export async function narrateWeek(options: {
  world: WorldState
  match: MatchReport | null
  event: GameEvent | null
  seasonPlayed: number
  weekPlayed: number
  apiKey: string
  settings: LlmSettingsLike
  signal?: AbortSignal
  onUsage?: (model: string | null, usage: LlmUsage) => void
  /** 流式叙事的增量回调：仅在开关打开且传输层支持时触发。 */
  onNarrative?: (partial: string) => void
}): Promise<WeekNarration> {
  const { world, match, event, apiKey, settings } = options
  if (settings.narrativeDensity === 'off') throw new LlmError('config', '叙事密度已关闭。')

  const playedWorld: WorldState = {
    ...world,
    season: options.seasonPlayed,
    week: options.weekPlayed,
  }
  const { parsed, result } = await submitWithValidation(
    {
      signal: options.signal,
      config: configFromSettings(settings),
      apiKey,
      system: buildWeekSystemPrompt(settings.narrativeDensity),
      user: buildWeekUserPrompt(world, match, event, playedWorld),
      tool: SUBMIT_WEEK_TOOL,
      maxTokens: maxTokensForDensity(settings.narrativeDensity),
      queries: readQueries({ world, match }, options.onUsage),
      stream: settings.streamNarrative === true,
      textField: 'narrativeZh',
      onText: options.onNarrative,
    },
    structured => validateWeek(structured.input, event),
    '请重新调用 submit_week，并严格遵守字段长度与 templateId 约束。',
    options.onUsage,
  )

  return withMediaTitle(playedWorld, parsed, formatWeek(options, parsed, result))
}

function withMediaTitle(playedWorld: WorldState, parsed: SubmitWeek, narration: WeekNarration) {
  const post = playedWorld.office?.publicity?.posts[0]
  const caption = sanitizeText(parsed.mediaTitleZh ?? '', 24)
  if (post?.season === playedWorld.season && post.week === playedWorld.week && /^[\p{Script=Han}，。！？、]{2,24}$/u.test(caption)) {
    narration.mediaPatch = { id: post.id, caption }
  }
  return narration
}

function formatWeek(
  options: { seasonPlayed: number; weekPlayed: number; event: GameEvent | null },
  parsed: SubmitWeek,
  result: StructuredResult,
): WeekNarration {
  const { event } = options
  const narrative: AiNarrative = {
    season: options.seasonPlayed,
    week: options.weekPlayed,
    headline: sanitizeText(parsed.headlineZh, 24) || '本周',
    body: sanitizeText(parsed.narrativeZh, 800),
    npcNote: parsed.npcNoteZh ? sanitizeText(parsed.npcNoteZh, 60) : undefined,
    suggestedAction: parsed.suggestedActionZh ? sanitizeText(parsed.suggestedActionZh, 30) : undefined,
    createdAt: new Date().toISOString(),
  }

  const eventPatch =
    parsed.event && event
      ? {
          templateId: event.templateId,
          title: sanitizeText(parsed.event.titleZh, 30) || event.title,
          body: sanitizeText(parsed.event.bodyZh, 320) || event.body,
        }
      : null

  return {
    narrative,
    eventPatch,
    usage: result.usage,
    model: result.model,
  }
}

export interface ChatReply {
  text: string
  actionId: 'none' | 'talk_coach' | 'rest' | 'extra_training' | 'media_interview'
  usage: LlmUsage
  model: string | null
}

export async function generateChatReply(options: {
  world: WorldState
  playerMessage: string
  apiKey: string
  settings: LlmSettingsLike
  signal?: AbortSignal
  onUsage?: (model: string | null, usage: LlmUsage) => void
}): Promise<ChatReply> {
  const { world, playerMessage, apiKey, settings } = options
  const { parsed, result } = await submitWithValidation(
    {
      signal: options.signal,
      config: configFromSettings(settings),
      apiKey,
      system: buildChatSystemPrompt(),
      user: buildChatUserPrompt(
        world,
        world.aiChat ?? [],
        playerMessage,
        actionUsedThisWeek(world),
      ),
      tool: SUBMIT_ACTION_TOOL,
      maxTokens: 500,
      queries: readQueries({ world, match: null }, options.onUsage),
    },
    structured => {
      const parsed = SUBMIT_ACTION_SCHEMA.safeParse(structured.input)
      if (!parsed.success) {
        throw new LlmError('invalid', parsed.error.issues[0]?.message ?? '对话字段不完整')
      }
      return parsed.data
    },
    '请重新调用 submit_action。',
    options.onUsage,
  )

  return {
    text: sanitizeText(parsed.replyZh, 400),
    actionId: parsed.actionId,
    usage: result.usage,
    model: result.model,
  }
}

export function applyWeekNarrative(
  world: WorldState,
  eventId: string | null,
  narration: WeekNarration,
): void {
  const event = eventId ? world.events[eventId] : undefined
  if (
    event &&
    event.status === 'open' &&
    narration.eventPatch &&
    narration.eventPatch.templateId === event.templateId
  ) {
    event.title = narration.eventPatch.title
    event.body = narration.eventPatch.body
    event.source = 'llm'
  }
  applyMediaTitle(world, narration)
  world.aiNarrative = narration.narrative
}

function applyMediaTitle(world: WorldState, narration: WeekNarration) {
  const post = world.office?.publicity?.posts[0]
  const patch = narration.mediaPatch
  if (patch && post?.id === patch.id && post.season === narration.narrative.season && post.week === narration.narrative.week) {
    post.caption = patch.caption
  }
}

export function accumulateUsage(world: WorldState, model: string | null, usage: LlmUsage): void {
  world.aiUsage = addUsage(world.aiUsage, model ?? 'unknown', usage)
}

export function usageCost(model: string, usage: LlmUsage): number {
  return estimateCostUsd(model, usage)
}
