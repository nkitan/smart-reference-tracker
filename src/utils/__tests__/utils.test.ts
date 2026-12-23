import { describe, expect, it } from 'vitest'
import { formatRelativeTime } from '../format'
import { validateLogPayload } from '../log-payload'
import { getSafeRedirectPath } from '../navigation'
import { buildReferenceSearchFilter, escapeLikePattern, sanitizeSearchTerm } from '../search'
import {
  isValidReferenceStatus,
  toCreateReferencePayload,
  validateReferenceField,
  validateReferenceForm,
} from '../validation'

describe('formatRelativeTime', () => {
  it('handles missing and invalid timestamps', () => {
    expect(formatRelativeTime(null)).toBe('Unknown time')
    expect(formatRelativeTime(undefined)).toBe('Unknown time')
    expect(formatRelativeTime('not-a-date')).toBe('Unknown time')
  })

  it('formats valid timestamps', () => {
    const now = new Date(Date.now() - 60_000).toISOString()
    expect(formatRelativeTime(now)).toMatch(/ago/)
  })
})

describe('getSafeRedirectPath', () => {
  it('accepts relative paths with query strings', () => {
    expect(getSafeRedirectPath('/dashboard?tab=references')).toBe('/dashboard?tab=references')
  })

  it('rejects external, protocol-relative, and auth-loop targets', () => {
    expect(getSafeRedirectPath('https://evil.example')).toBe('/dashboard')
    expect(getSafeRedirectPath('//evil.example')).toBe('/dashboard')
    expect(getSafeRedirectPath('/\\evil.example')).toBe('/dashboard')
    expect(getSafeRedirectPath('/login?next=/x')).toBe('/dashboard')
    expect(getSafeRedirectPath('/register')).toBe('/dashboard')
    expect(getSafeRedirectPath('/dash\nboard')).toBe('/dashboard')
    expect(getSafeRedirectPath(undefined, '/home')).toBe('/home')
  })
})

describe('search helpers', () => {
  it('sanitizes PostgREST syntax and control characters', () => {
    expect(sanitizeSearchTerm('  fever, cough():\n"x"\\  ')).toBe('fever cough x')
    expect(sanitizeSearchTerm('a'.repeat(200))).toHaveLength(100)
  })

  it('escapes SQL LIKE wildcards', () => {
    expect(escapeLikePattern('50%_off\\')).toBe('50\\%\\_off\\\\')
  })

  it('builds a filter for a non-empty term and null otherwise', () => {
    expect(buildReferenceSearchFilter('   ')).toBeNull()
    expect(buildReferenceSearchFilter('p_100%')).toBe(
      'patient_name.ilike.%p\\_100\\%%,patient_id.ilike.%p\\_100\\%%,provisional_diagnosis.ilike.%p\\_100\\%%',
    )
  })
})

describe('validateLogPayload', () => {
  it('rejects malformed payloads', () => {
    expect(validateLogPayload(null)).toEqual({ ok: false, error: 'Log payload must be a JSON object' })
    expect(validateLogPayload({ message: '  ' })).toEqual({ ok: false, error: 'Log message is required' })
    expect(validateLogPayload({ message: 'hi', level: 'trace' })).toEqual({ ok: false, error: 'Invalid log level' })
  })

  it('sanitizes valid entries and truncates large fields', () => {
    const result = validateLogPayload({
      message: `  hello ${'x'.repeat(3000)}  `,
      level: 'WARN',
      timestamp: '2024-01-01T00:00:00Z',
      data: { key: 'value' },
      context: { url: 'https://example.com', userId: 'user-1', sessionId: '' },
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.entry.level).toBe('warn')
    expect(result.entry.timestamp).toBe('2024-01-01T00:00:00.000Z')
    expect(result.entry.message).toMatch(/\[truncated\]$/)
    expect(result.entry.data).toEqual({ key: 'value' })
    expect(result.entry.context).toEqual({ url: 'https://example.com', userId: 'user-1' })
  })

  it('falls back to current timestamp for invalid dates', () => {
    const result = validateLogPayload({ message: 'hi', timestamp: 'nope' })
    expect(result.ok).toBe(true)
    if (result.ok) expect(Number.isNaN(new Date(result.entry.timestamp).getTime())).toBe(false)
  })
})

describe('reference validation', () => {
  const valid = {
    patient_id: 'PAT-123',
    patient_name: 'Jane Doe',
    provisional_diagnosis: 'Appendicitis',
    admitted_dept: 'Surgery',
    reason: 'Needs specialist review urgently',
    to_department_id: '12',
  }

  it('accepts valid form values and converts the payload', () => {
    expect(validateReferenceForm(valid)).toEqual({})
    expect(toCreateReferencePayload(valid)).toEqual({
      patient_id: 'PAT-123',
      patient_name: 'Jane Doe',
      provisional_diagnosis: 'Appendicitis',
      admitted_dept: 'Surgery',
      reason: 'Needs specialist review urgently',
      to_department_id: 12,
    })
  })

  it('reports field errors and rejects invalid departments', () => {
    expect(validateReferenceField('patient_id', 'ab')).toMatch(/at least 3/)
    expect(validateReferenceField('reason', 'short')).toMatch(/at least 10/)
    expect(validateReferenceField('to_department_id', '0')).toMatch(/valid department/)
    expect(validateReferenceField('to_department_id', 'abc')).toMatch(/valid department/)
    expect(() => toCreateReferencePayload({ ...valid, to_department_id: '-1' })).toThrow()
    expect(() => toCreateReferencePayload({ ...valid, patient_name: '   ' })).toThrow()
  })

  it('guards status values', () => {
    expect(isValidReferenceStatus('SENT')).toBe(true)
    expect(isValidReferenceStatus('UNKNOWN')).toBe(false)
    expect(isValidReferenceStatus(null)).toBe(false)
  })
})
