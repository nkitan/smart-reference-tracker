/**
 * Helper functions for handling Supabase errors gracefully
 */

/**
 * Extracts a user-friendly error message from a Supabase error
 * @param error - The error object from Supabase
 * @returns A user-friendly error message
 */
export function extractErrorMessage(error: unknown): string {
  if (!error) return 'An unknown error occurred'

  const errObj = typeof error === 'object' && error !== null ? error as Record<string, unknown> : {}
  const message = typeof (errObj as { message?: unknown }).message === 'string' ? (errObj as { message: string }).message : undefined
  const code = typeof (errObj as { code?: unknown }).code === 'string' ? (errObj as { code: string }).code : undefined

  if (code && code.startsWith('P')) {
    return getPgErrorMessage({ code, message })
  }
  if (message?.includes('Email not confirmed')) return 'Please check your email to confirm your account before logging in'
  if (message?.includes('Invalid login credentials')) return 'The email or password you entered is incorrect'
  if (message?.includes('Email already registered')) return 'An account with this email already exists'
  if (message?.includes('JWT expired')) return 'Your session has expired. Please sign in again'
  return message || 'An error occurred while processing your request'
}

/**
 * Extracts a user-friendly message from PostgreSQL errors
 * @param error - The PostgreSQL error object
 * @returns A user-friendly error message
 */
function getPgErrorMessage(error: { code?: string; message?: string }): string {
  // Handle common PostgreSQL errors
  switch (error.code) {
    case 'P0001': // RLS policy violation
      return 'You do not have permission to perform this action'
    case 'P0002': // No data found
      return 'The requested information could not be found'
    case '23505': // Unique violation
      return 'This information already exists in the database'
    case '23503': // Foreign key violation
      return 'This action cannot be completed because it references invalid data'
    case '42P01': // Undefined table
      return 'Database configuration error: Table not found'
    default:
      return error.message || 'A database error occurred'
  }
}

/**
 * A wrapper for Supabase operations that handles errors consistently
 * @param operation - A function that performs a Supabase operation
 * @returns The result of the operation or throws a formatted error
 */
export async function withErrorHandling<T>(operation: () => Promise<{data: T | null, error: unknown}>): Promise<T> {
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
    if (error && typeof error === 'object' && 'message' in error) {
      throw error as Error
    }
    throw new Error(extractErrorMessage(error))
  }
}
