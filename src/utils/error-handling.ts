/**
 * Helper functions for handling Supabase and PostgreSQL errors gracefully.
 */

const PG_ERROR_MESSAGES: Record<string, string> = {
  '23505': 'This information already exists in the database',
  '23503': 'This action cannot be completed because it references invalid data',
  '23502': 'A required field is missing',
  '23514': 'The submitted value is not allowed',
  '42P01': 'Database configuration error: table not found',
  '42501': 'You do not have permission to perform this action',
  P0001: 'You do not have permission to perform this action',
  P0002: 'The requested information could not be found',
}

/**
 * Extracts a user-friendly error message from a Supabase, PostgreSQL, or
 * generic error value.
 */
export function extractErrorMessage(error: unknown): string {
  if (!error) return 'An unknown error occurred'

  if (typeof error === 'string') {
    return mapMessage(error)
  }

  if (error instanceof Error && error.message) {
    return mapMessage(error.message)
  }

  if (typeof error !== 'object') {
    return 'An error occurred while processing your request'
  }

  const errObj = error as Record<string, unknown>
  const message = typeof errObj.message === 'string' ? errObj.message : undefined
  const code = typeof errObj.code === 'string' ? errObj.code : undefined
  const errorDescription =
    typeof errObj.error_description === 'string' ? errObj.error_description : undefined

  if (code && PG_ERROR_MESSAGES[code]) {
    return PG_ERROR_MESSAGES[code]
  }
  if (code?.startsWith('P') && /^P[0-9A-Z]{4}$/.test(code)) {
    return 'A database error occurred'
  }

  const resolvedMessage = message || errorDescription
  if (resolvedMessage) {
    return mapMessage(resolvedMessage)
  }

  return 'An error occurred while processing your request'
}

function mapMessage(message: string): string {
  if (message.includes('Email not confirmed')) {
    return 'Please check your email to confirm your account before logging in'
  }
  if (message.includes('Invalid login credentials')) {
    return 'The email or password you entered is incorrect'
  }
  if (message.includes('Email already registered') || message.includes('User already registered')) {
    return 'An account with this email already exists'
  }
  if (message.includes('JWT expired') || message.includes('invalid JWT')) {
    return 'Your session has expired. Please sign in again'
  }
  return message
}

/**
 * Runs a Supabase operation and throws an Error with a user-friendly message
 * when the operation fails or returns no data.
 */
export async function withErrorHandling<T>(
  operation: () => Promise<{ data: T | null; error: unknown }>,
): Promise<T> {
  try {
    const { data, error } = await operation()

    if (error) {
      throw new Error(extractErrorMessage(error))
    }

    if (data === null) {
      throw new Error('No data returned from the operation')
    }

    return data
  } catch (error: unknown) {
    if (error instanceof Error) {
      throw error
    }
    throw new Error(extractErrorMessage(error))
  }
}
