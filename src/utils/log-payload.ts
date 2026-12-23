/**
 * Validation and normalization for client error log payloads accepted by
 * POST /api/log.
 */

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const
export type LogLevelName = (typeof LOG_LEVELS)[number]

export interface SanitizedLogEntry {
  timestamp: string
  level: LogLevelName
  message: string
  data?: unknown
  context: {
    url: string
    userId?: string
    sessionId?: string
  }
}

export type LogPayloadValidation =
  | { ok: true; entry: SanitizedLogEntry }
  | { ok: false; error: string }

const MAX_MESSAGE_LENGTH = 2000
const MAX_URL_LENGTH = 2000
const MAX_ID_LENGTH = 128
const MAX_DATA_LENGTH = 4000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}... [truncated]` : value
}

function sanitizeData(data: unknown): unknown {
  if (data === undefined) return undefined
  try {
    const serialized = JSON.stringify(data)
    if (serialized === undefined) return String(data)
    if (serialized.length > MAX_DATA_LENGTH) {
      return `${serialized.slice(0, MAX_DATA_LENGTH)}... [truncated]`
    }
    return JSON.parse(serialized)
  } catch {
    return truncate(String(data), MAX_DATA_LENGTH)
  }
}

export function validateLogPayload(payload: unknown): LogPayloadValidation {
  if (!isRecord(payload)) {
    return { ok: false, error: 'Log payload must be a JSON object' }
  }

  const message = typeof payload.message === 'string' ? payload.message.trim() : ''
  if (!message) {
    return { ok: false, error: 'Log message is required' }
  }

  const rawLevel = typeof payload.level === 'string' ? payload.level.toLowerCase() : 'error'
  if (!(LOG_LEVELS as readonly string[]).includes(rawLevel)) {
    return { ok: false, error: 'Invalid log level' }
  }

  const rawTimestamp = typeof payload.timestamp === 'string' ? payload.timestamp : ''
  const parsedTimestamp = rawTimestamp ? new Date(rawTimestamp) : new Date()
  const timestamp = Number.isNaN(parsedTimestamp.getTime())
    ? new Date().toISOString()
    : parsedTimestamp.toISOString()

  const context = isRecord(payload.context) ? payload.context : {}
  const url = typeof context.url === 'string' ? truncate(context.url, MAX_URL_LENGTH) : ''
  const userId =
    typeof context.userId === 'string' && context.userId
      ? truncate(context.userId, MAX_ID_LENGTH)
      : undefined
  const sessionId =
    typeof context.sessionId === 'string' && context.sessionId
      ? truncate(context.sessionId, MAX_ID_LENGTH)
      : undefined

  return {
    ok: true,
    entry: {
      timestamp,
      level: rawLevel as LogLevelName,
      message: truncate(message, MAX_MESSAGE_LENGTH),
      ...(payload.data !== undefined ? { data: sanitizeData(payload.data) } : {}),
      context: {
        url,
        ...(userId ? { userId } : {}),
        ...(sessionId ? { sessionId } : {}),
      },
    },
  }
}
