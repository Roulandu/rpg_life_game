import {
  HttpError,
  selectHttp,
  type HttpMode,
  type HttpPort,
  type HttpRequest,
  type HttpResponse,
} from '../platform'
import { LlmError, type NetworkMode } from './types'

export type { HttpRequest, HttpResponse }

export interface LlmTransport {
  readonly kind: 'browser' | 'native'
  /** 原生端口拿不到 SSE 增量；为 false 时调用方必须退回 send。 */
  readonly canStream: boolean
  send(request: HttpRequest): Promise<HttpResponse>
  stream(request: HttpRequest, onData: (text: string) => void): Promise<HttpResponse>
}

function toLlmError(error: HttpError): LlmError {
  return new LlmError(error.kind, error.message, { retryable: error.retryable })
}

function toHttpMode(mode: NetworkMode): HttpMode {
  if (mode === 'native') return 'native'
  if (mode === 'auto') return 'auto'
  return 'browser'
}

export function createTransport(mode: NetworkMode = 'auto'): LlmTransport {
  let port: HttpPort
  try {
    port = selectHttp(toHttpMode(mode))
  } catch (error) {
    if (error instanceof HttpError) throw toLlmError(error)
    throw error
  }

  return {
    kind: port.kind,
    canStream: typeof port.stream === 'function',
    async send(request) {
      try {
        return await port.send(request)
      } catch (error) {
        if (error instanceof HttpError) throw toLlmError(error)
        throw error
      }
    },
    async stream(request, onData) {
      try {
        if (!port.stream) return await port.send(request)
        return await port.stream(request, onData)
      } catch (error) {
        if (error instanceof HttpError) throw toLlmError(error)
        throw error
      }
    },
  }
}
