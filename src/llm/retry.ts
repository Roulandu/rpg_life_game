// 请求重试的共享策略：非流式与流式共用同一退避与错误映射，保证两条路径的失败语义一致。
import { createTransport, type LlmTransport } from './transport'
import { LlmError, type LlmConfig } from './types'

const RETRY_DELAYS_MS = [500, 1_400]

function detailFromBody(bodyText: string): string {
  try {
    const data = JSON.parse(bodyText) as {
      error?: { message?: string } | string
      message?: string
    }
    if (typeof data.error === 'string') return data.error
    if (data.error?.message) return data.error.message
    if (data.message) return data.message
  } catch {
    // 非 JSON 响应直接用截断文本。
  }
  return bodyText.slice(0, 240)
}

function errorKindForStatus(status: number): LlmError['kind'] {
  if (status === 401 || status === 403) return 'auth'
  if (status === 429) return 'rate'
  if (status === 404) return 'config'
  if (status >= 500) return 'server'
  return 'invalid'
}

export function errorFromResponse(response: { status: number; bodyText: string }): LlmError {
  const kind = errorKindForStatus(response.status)
  const detail = detailFromBody(response.bodyText)
  const prefix =
    kind === 'auth'
      ? '鉴权失败'
      : kind === 'rate'
        ? '请求受限'
        : kind === 'config'
          ? '接口地址或模型不存在'
          : kind === 'server'
            ? '供应商错误'
            : '请求无效'
  return new LlmError(kind, `${prefix}（HTTP ${response.status}）：${detail}`, {
    status: response.status,
    retryable: kind === 'rate' || kind === 'server' || response.status === 408,
  })
}

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new LlmError('cancelled', '已取消重试'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, ms)
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}

export async function retryAttempt<T>(
  signal: AbortSignal | undefined,
  exec: () => Promise<T>,
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await exec()
    } catch (error) {
      if (!(error instanceof LlmError)) throw error
      if (!error.retryable || attempt === 2) throw error
      lastError = error
    }
    await sleep(RETRY_DELAYS_MS[attempt] ?? 1_400, signal)
  }
  throw lastError instanceof LlmError ? lastError : new LlmError('network', '请求失败')
}

export function makeTransport(config: LlmConfig): LlmTransport {
  return createTransport(config.networkMode ?? 'auto')
}
