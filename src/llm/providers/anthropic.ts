import type { HttpRequest } from '../transport'
import { LlmError, type LlmConfig, type StructuredResult } from '../types'
import {
  clampTemperature,
  parseJsonBody,
  parseModelOnly,
  pingTestRequest,
  usageFrom,
  type NormalizedCall,
  type NormalizedTurn,
  type ProviderAdapter,
  type StreamFragments,
  type ToolRequestInput,
  type ToolSpec,
  type TurnStep,
  type TurnsRequestInput,
} from './common'
import { parseEventJson } from './common'

interface AnthropicBlock {
  type?: string
  id?: string
  name?: string
  input?: unknown
  text?: string
}

interface AnthropicResponse {
  model?: string
  content?: AnthropicBlock[]
  usage?: { input_tokens?: number; output_tokens?: number }
}

function endpoint(config: LlmConfig): string {
  let base = (config.baseUrl?.trim() || 'https://api.anthropic.com').replace(/\/+$/, '')
  if (base.endsWith('/messages')) return base
  if (base.endsWith('/v1')) return `${base}/messages`
  return `${base}/v1/messages`
}

function headers(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  }
}

function renderTurnStep(step: TurnStep): { role: string; content: unknown } {
  if (step.role === 'user') return { role: 'user', content: step.text }
  if (step.role === 'result') {
    return { role: 'user', content: [{ type: 'tool_result', tool_use_id: step.callId, content: step.content }] }
  }
  return {
    role: 'assistant',
    content: [
      ...(step.text ? [{ type: 'text', text: step.text }] : []),
      ...step.calls.map(call => ({ type: 'tool_use', id: call.id, name: call.name, input: call.args })),
    ],
  }
}

function readBlocks(bodyText: string) {
  const data = parseJsonBody<AnthropicResponse>(bodyText)
  const blocks = Array.isArray(data?.content) ? data.content.filter(Boolean) : []
  return { data, blocks }
}

function textOf(blocks: AnthropicBlock[]): string {
  return blocks
    .filter(block => block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

function toolCallsOf(blocks: AnthropicBlock[]): NormalizedCall[] {
  return blocks
    .filter(block => block.type === 'tool_use')
    .map(block => ({
      id: typeof block.id === 'string' ? block.id : undefined,
      name: block.name,
      args: block.input,
    }))
}

function requestWithTools(
  config: LlmConfig,
  apiKey: string,
  body: Record<string, unknown>,
  tools: ToolSpec[],
  toolChoice: unknown,
): HttpRequest {
  return {
    url: endpoint(config),
    headers: headers(apiKey),
    body: JSON.stringify({
      ...body,
      tools: tools.map(tool => ({ name: tool.name, description: tool.description, input_schema: tool.parameters })),
      tool_choice: toolChoice,
    }),
  }
}

function responseUsage(data: AnthropicResponse) {
  return usageFrom(data.usage?.input_tokens, data.usage?.output_tokens)
}

export const anthropicAdapter: ProviderAdapter = {
  buildToolRequest({ config, apiKey, system, user, tool, maxTokens, stream }: ToolRequestInput): HttpRequest {
    return requestWithTools(
      config,
      apiKey,
      {
        model: config.model,
        max_tokens: maxTokens,
        temperature: clampTemperature(config.temperature, 1),
        system,
        messages: [{ role: 'user', content: user }],
        ...(stream ? { stream: true } : {}),
      },
      [tool],
      { type: 'tool', name: tool.name },
    )
  },

  parseToolResponse(bodyText: string, toolName: string): StructuredResult {
    const { data, blocks } = readBlocks(bodyText)
    const toolBlock = toolCallsOf(blocks).find(call => call.name === toolName)
    if (!toolBlock?.args || typeof toolBlock.args !== 'object') {
      throw new LlmError('invalid', '响应里没有 submit 工具调用')
    }
    return {
      input: toolBlock.args,
      text: textOf(blocks),
      usage: responseUsage(data),
      model: data.model ?? null,
    }
  },

  buildTestRequest(config: LlmConfig, apiKey: string): HttpRequest {
    return pingTestRequest(endpoint(config), headers(apiKey), {
      model: config.model,
      max_tokens: 1,
      temperature: 0,
    })
  },

  parseTestResponse: parseModelOnly,

  buildTurnsRequest({ config, apiKey, system, steps, tools, forceTool, maxTokens, stream }: TurnsRequestInput): HttpRequest {
    return requestWithTools(
      config,
      apiKey,
      {
        model: config.model,
        max_tokens: maxTokens,
        temperature: clampTemperature(config.temperature, 1),
        system,
        messages: steps.map(renderTurnStep),
        ...(stream ? { stream: true } : {}),
      },
      tools,
      forceTool ? { type: 'tool', name: forceTool } : { type: 'auto' },
    )
  },

  parseTurnsResponse(bodyText: string): NormalizedTurn {
    const { data, blocks } = readBlocks(bodyText)
    return {
      calls: toolCallsOf(blocks),
      text: textOf(blocks),
      usage: responseUsage(data),
      model: data.model ?? null,
    }
  },

  streamEvent(data: string): StreamFragments {
    const parsed = parseEventJson(data)
    if (!parsed) return {}
    switch (parsed.type) {
      case 'message_start': return messageStartFrag(parsed)
      case 'content_block_start': return blockStartFrag(parsed)
      case 'content_block_delta': return blockDeltaFrag(parsed)
      case 'message_delta': return usageOf(parsed)
      default: return {}
    }
  },
}

function messageStartFrag(parsed: Record<string, unknown>): StreamFragments {
  const message = parsed.message as Record<string, unknown> | undefined
  return {
    model: typeof message?.model === 'string' ? message.model : undefined,
    ...usageOf({ usage: message?.usage }),
  }
}

function blockStartFrag(parsed: Record<string, unknown>): StreamFragments {
  const block = parsed.content_block as Record<string, unknown> | undefined
  if (block?.type !== 'tool_use') return {}
  return {
    callId: typeof block.id === 'string' ? block.id : undefined,
    callName: typeof block.name === 'string' ? block.name : undefined,
  }
}

function blockDeltaFrag(parsed: Record<string, unknown>): StreamFragments {
  const delta = parsed.delta as Record<string, unknown> | undefined
  if (delta?.type === 'input_json_delta' && typeof delta.partial_json === 'string') {
    return { argsDelta: delta.partial_json }
  }
  if (delta?.type === 'text_delta' && typeof delta.text === 'string') {
    return { textDelta: delta.text }
  }
  return {}
}

function usageOf(parsed: Record<string, unknown>): StreamFragments {
  const usage = parsed.usage as Record<string, unknown> | undefined
  return usage ? { usage: usageFrom(usage.input_tokens, usage.output_tokens) } : {}
}
