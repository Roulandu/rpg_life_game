import { createTransport } from './transport'
import {
  adapterFor,
  assertConfig,
  runToolTask,
  sendWithRetry,
  type CallToolOptions,
} from './turns'
import { describeLlmError, type LlmConfig, type StructuredResult } from './types'

export type { CallToolOptions } from './turns'

export async function callStructuredTool(options: CallToolOptions): Promise<StructuredResult> {
  if (options.queries) return runToolTask(options)
  assertConfig(options.config, options.apiKey)
  const adapter = adapterFor(options.config)
  const transport = createTransport(options.config.networkMode ?? 'auto')
  const request = adapter.buildToolRequest(options)
  const response = await sendWithRetry(transport, { ...request, signal: options.signal })
  return adapter.parseToolResponse(response.bodyText, options.tool.name)
}

export interface ConnectionTestResult {
  ok: boolean
  message: string
  latencyMs: number
  model: string | null
}

export async function testLlmConnection(config: LlmConfig, apiKey: string): Promise<ConnectionTestResult> {
  const started = Date.now()
  try {
    assertConfig(config, apiKey)
    const adapter = adapterFor(config)
    const transport = createTransport(config.networkMode ?? 'auto')
    const response = await sendWithRetry(transport, adapter.buildTestRequest(config, apiKey))
    const parsed = adapter.parseTestResponse(response.bodyText)
    const via = transport.kind === 'native' ? 'Android 原生 HTTP' : '浏览器直连'
    return {
      ok: true,
      message: `连接成功（${via}，${Date.now() - started} ms）${parsed.model ? ` · ${parsed.model}` : ''}`,
      latencyMs: Date.now() - started,
      model: parsed.model,
    }
  } catch (error) {
    return {
      ok: false,
      message: describeLlmError(error),
      latencyMs: Date.now() - started,
      model: null,
    }
  }
}
