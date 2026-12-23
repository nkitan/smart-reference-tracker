/**
 * Pure helpers for building safe PostgREST `.or()` search filters.
 */

const MAX_SEARCH_TERM_LENGTH = 100

/**
 * Removes control characters and PostgREST filter syntax characters from a
 * user search term so it can be embedded in an `.or()` expression safely.
 * Commas, parentheses, colons, quotes, and backslashes are replaced with
 * spaces; surrounding whitespace is trimmed.
 */
export function sanitizeSearchTerm(term: string): string {
  if (typeof term !== 'string') return ''
  return term
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[,():"\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SEARCH_TERM_LENGTH)
}

/**
 * Escapes SQL LIKE/ILIKE wildcard characters so user input is matched
 * literally by PostgreSQL.
 */
export function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&')
}

/**
 * Builds the `.or()` filter for searching patient name, ID, and diagnosis.
 * Returns null when the sanitized term is empty.
 */
export function buildReferenceSearchFilter(rawTerm: string): string | null {
  const sanitized = sanitizeSearchTerm(rawTerm)
  if (!sanitized) return null

  const pattern = escapeLikePattern(sanitized)
  return [
    `patient_name.ilike.%${pattern}%`,
    `patient_id.ilike.%${pattern}%`,
    `provisional_diagnosis.ilike.%${pattern}%`,
  ].join(',')
}
