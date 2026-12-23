/**
 * Validates post-login redirect targets so only same-origin relative paths
 * are followed.
 */
export function getSafeRedirectPath(
  value: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!value) return fallback

  const trimmed = value.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback
  }

  // Reject control characters that can confuse URL parsing.
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
    return fallback
  }

  // Avoid redirect loops back to auth pages.
  const pathname = trimmed.split(/[?#]/)[0]
  if (pathname === '/login' || pathname === '/register') {
    return fallback
  }

  return trimmed
}
