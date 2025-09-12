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
interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: unknown;
  context?: {
    url: string;
    userId?: string;
    sessionId?: string;
  };
}

// Maximum number of logs to keep in memory
const MAX_LOGS = 100;

// In-memory log storage
let logHistory: LogEntry[] = [];

/**
 * Add a log entry
 * @param level - The log level
 * @param message - The log message
 * @param data - Optional data to include with the log
 * @param userId - Optional user ID
 * @param sessionId - Optional session ID
 */
function addLog(
  level: LogLevel,
  message: string,
  data?: unknown,
  userId?: string,
  sessionId?: string,
): void {
  // Create log entry
  const logEntry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    data,
    context: {
      url: typeof window !== 'undefined' ? window.location.href : '',
      userId,
      sessionId,
    },
  };
  
  // Add to history (and limit size)
  logHistory = [logEntry, ...logHistory].slice(0, MAX_LOGS);
  
  // Output to console
  switch (level) {
    case LogLevel.DEBUG:
      console.debug(message, data);
      break;
    case LogLevel.INFO:
      console.info(message, data);
      break;
    case LogLevel.WARN:
      console.warn(message, data);
      break;
    case LogLevel.ERROR:
      console.error(message, data);
      break;
  }
  
  // For error level, we could send to a backend service
  if (level === LogLevel.ERROR && process.env.NODE_ENV === 'production') {
    sendErrorToServer(logEntry).catch(console.error);
  }
}

/**
 * Send error to server for tracking
 * @param logEntry - The log entry to send
 */
async function sendErrorToServer(logEntry: LogEntry): Promise<void> {
  try {
    await fetch('/api/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logEntry),
    });
  } catch (error) {
    // Silent fail for logging service
    console.error('Failed to send error to server:', error);
  }
}

/**
 * Get the current log history
 * @returns Array of log entries
 */
export function getLogHistory(): LogEntry[] {
  return [...logHistory];
}

/**
 * Clear the log history
 */
export function clearLogHistory(): void {
  logHistory = [];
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
};
