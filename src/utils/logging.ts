/**
 * Utility for client-side logging and error tracking
 */

// Log levels
export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

// Interface for log entries
export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  data?: unknown
  context?: {
    url: string
    userId?: string
    sessionId?: string
  }
}

// Maximum number of logs to keep in memory
const MAX_LOGS = 100

// In-memory log storage
let logHistory: LogEntry[] = []

function normalizeLogData(data: unknown): unknown {
  if (data instanceof Error) {
    return {
      name: data.name,
      message: data.message,
      stack: data.stack,
    }
  }
  return data
}

/**
 * Add a log entry
 */
function addLog(
  level: LogLevel,
  message: string,
  data?: unknown,
  userId?: string,
  sessionId?: string,
): void {
  const normalizedData = normalizeLogData(data)
  const logEntry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    data: normalizedData,
    context: {
      url: typeof window !== 'undefined' ? window.location.href : '',
      userId,
      sessionId,
    },
  }

  // Add to history (and limit size)
  logHistory = [logEntry, ...logHistory].slice(0, MAX_LOGS)

  // Output to console
  switch (level) {
    case LogLevel.DEBUG:
      console.debug(message, normalizedData)
      break
    case LogLevel.INFO:
      console.info(message, normalizedData)
      break
    case LogLevel.WARN:
      console.warn(message, normalizedData)
      break
    case LogLevel.ERROR:
      console.error(message, normalizedData)
      break
  }

  // For error level, send to the server logging endpoint in production
  if (
    level === LogLevel.ERROR &&
    process.env.NODE_ENV === 'production' &&
    typeof window !== 'undefined'
  ) {
    void sendErrorToServer(logEntry)
  }
}

/**
 * Send error to server for tracking
 */
async function sendErrorToServer(logEntry: LogEntry): Promise<void> {
  try {
    const response = await fetch('/api/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logEntry),
      keepalive: true,
    })
    if (!response.ok) {
      console.error('Failed to send error to server:', response.status)
    }
  } catch (error) {
    // Silent fail for logging service
    console.error('Failed to send error to server:', error)
  }
}

/**
 * Get the current log history
 */
export function getLogHistory(): LogEntry[] {
  return [...logHistory]
}

/**
 * Clear the log history
 */
export function clearLogHistory(): void {
  logHistory = []
}

// Export log functions
export const Logger = {
  debug: (message: string, data?: unknown, userId?: string, sessionId?: string) =>
    addLog(LogLevel.DEBUG, message, data, userId, sessionId),
  info: (message: string, data?: unknown, userId?: string, sessionId?: string) =>
    addLog(LogLevel.INFO, message, data, userId, sessionId),
  warn: (message: string, data?: unknown, userId?: string, sessionId?: string) =>
    addLog(LogLevel.WARN, message, data, userId, sessionId),
  error: (message: string, error?: unknown, userId?: string, sessionId?: string) =>
    addLog(LogLevel.ERROR, message, error, userId, sessionId),
  getHistory: getLogHistory,
  clear: clearLogHistory,
}
