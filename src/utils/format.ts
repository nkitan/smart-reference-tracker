import { formatDistanceToNow } from 'date-fns'

/**
 * Formats a timestamp relative to now, returning a safe fallback for missing
 * or unparseable dates instead of throwing during render.
 */
export function formatRelativeTime(value: string | Date | null | undefined): string {
  if (!value) return 'Unknown time'

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown time'

  try {
    return formatDistanceToNow(date, { addSuffix: true })
  } catch {
    return 'Unknown time'
  }
}
