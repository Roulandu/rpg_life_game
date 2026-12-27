import { CapacitorHttp } from '@capacitor/core'
import { isNativePlatform } from './native'

export interface HttpRequest {
  url: string
  headers: Record<string, string>
  body: string
  timeoutMs?: number
  signal?: AbortSignal
}

export interface HttpResponse {
  status: number
  bodyText: string
}

export type HttpErrorKind = 'cancelled' | 'timeout' | 'network' | 'config'
export type HttpMode = 'auto' | 'browser' | 'native'

export class HttpError extends Error {
  readonly kind: HttpErrorKind
  readonly retryable: boolean

  constructor(kind: HttpErrorKind, message: string, retryable = false) {
    super(message)
    this.name = 'HttpError'
    this.kind = kind
    this.retryable = retryable
  }
}

export interface HttpPort {
  readonly kind: 'browser' | 'native'
  send(request: HttpRequest): Promise<HttpResponse>
  /** 浏览器流式读取 SSE；原生端口不支持，缺省即能力缺失，调用方必须回退 send。 */
  stream?(request: HttpRequest, onData: (text: string) => void): Promise<HttpResponse>
}

const DEFAULT_TIMEOUT_MS = 45_000

function cancelled() {
  return new HttpError('cancelled', '请求已取消')
}

async function waitForNative<T>(pending: Promise<T>, signal?: AbortSignal) {
  if (!signal) return pending
  let abort!: () => void
  const stopped = new Promise<never>((_, reject) => {
    abort = () => reject(cancelled())
    signal.addEventListener('abort', abort, { once: true })
  })
  try {
    return await Promise.race([pending, stopped])
  } finally {
    signal.removeEventListener('abort', abort)
  }
}

function browserFailure(error: unknown, signal: AbortSignal, timeoutMs: number) {
  if (signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
    return new HttpError('timeout', `请求超过 ${Math.round(timeoutMs / 1000)} 秒`, true)
  }
  return new HttpError('network', '网络请求失败', true)
}

async function readStreamed(response: Response, onData: (text: string) => void): Promise<string> {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let full = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    const text = decoder.decode(value, { stream: true })
    full += text
    onData(text)
  }
  const tail = decoder.decode()
  if (tail) full += tail
  return full
}

async function postBrowser(
  { url, headers, body, timeoutMs = DEFAULT_TIMEOUT_MS, signal }: HttpRequest,
  read: (response: Response) => Promise<string>,
): Promise<HttpResponse> {
  if (signal?.aborted) throw cancelled()
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    })
    const bodyText = await read(response)
    if (signal?.aborted) throw cancelled()
    return { status: response.status, bodyText }
  } catch (error) {
    if (error instanceof HttpError) throw error
    if (signal?.aborted) throw cancelled()
    throw browserFailure(error, controller.signal, timeoutMs)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

export const browserHttp: HttpPort = {
  kind: 'browser',
  send(request) {
    return postBrowser(request, response => response.text())
  },
  // 非 2xx 或没有流：整段读回，让上层走既有的状态码错误映射。
  stream(request, onData) {
    return postBrowser(request, response =>
      response.ok && response.body ? readStreamed(response, onData) : response.text())
  },
}

export const nativeHttp: HttpPort = {
  kind: 'native',
  async send({ url, headers, body, timeoutMs = DEFAULT_TIMEOUT_MS, signal }) {
    if (signal?.aborted) throw cancelled()
    let data: unknown
    try {
      data = JSON.parse(body)
    } catch {
      throw new HttpError('config', '请求体不是有效 JSON。')
    }

    try {
      const response = await waitForNative(CapacitorHttp.post({
        url,
        headers,
        data,
        connectTimeout: 15_000,
        readTimeout: timeoutMs,
        responseType: 'json',
      }), signal)
      const bodyText = typeof response.data === 'string' ? response.data : JSON.stringify(response.data)
      return { status: response.status, bodyText }
    } catch (error) {
      if (signal?.aborted) throw cancelled()
      const message = error instanceof Error ? error.message : String(error)
      if (/timeout|timed out/i.test(message)) {
        throw new HttpError('timeout', message, true)
      }
      throw new HttpError('network', message, true)
    }
  },
}

export function selectHttp(mode: HttpMode = 'auto'): HttpPort {
  const native = isNativePlatform()
  if (mode === 'native' && !native) {
    throw new HttpError('config', '原生 HTTP 模式只能在 Android 应用中使用。')
  }
  if (mode === 'native' || (mode === 'auto' && native)) return nativeHttp
  return browserHttp
}
