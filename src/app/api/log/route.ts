/**
 * API endpoint for client-side error logging.
 *
 * Accepts a small, validated JSON payload and applies a best-effort in-memory
 * rate limit per client IP.
 */
import { NextResponse, type NextRequest } from 'next/server'
import { validateLogPayload } from '@/utils/log-payload'

const MAX_BODY_BYTES = 16 * 1024
const RATE_LIMIT_WINDOW_MS = 60 * 1000
const RATE_LIMIT_MAX_REQUESTS = 30
const MAX_TRACKED_CLIENTS = 5000

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitMap = new Map<string, RateLimitEntry>()

function getClientKey(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const first = forwardedFor.split(',')[0]?.trim()
    if (first) return first
  }
  return request.headers.get('x-real-ip') || 'unknown'
}

function pruneRateLimitMap(now: number): void {
  if (rateLimitMap.size < MAX_TRACKED_CLIENTS) return
  for (const [key, entry] of rateLimitMap) {
    if (entry.resetAt <= now) {
      rateLimitMap.delete(key)
    }
  }
}

function isRateLimited(clientKey: string, now: number): boolean {
  pruneRateLimitMap(now)
  const existing = rateLimitMap.get(clientKey)
  if (!existing || existing.resetAt <= now) {
    rateLimitMap.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return false
  }
  existing.count += 1
  return existing.count > RATE_LIMIT_MAX_REQUESTS
}

export async function POST(request: NextRequest) {
  try {
    const now = Date.now()
    const clientKey = getClientKey(request)
    if (isRateLimited(clientKey, now)) {
      return NextResponse.json(
        { error: 'Too many log requests. Please try again later.' },
        { status: 429 },
      )
    }

    const contentLengthHeader = request.headers.get('content-length')
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Log payload too large' }, { status: 413 })
    }

    const rawBody = await request.text()
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Log payload too large' }, { status: 413 })
    }

    let parsedBody: unknown
    try {
      parsedBody = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
    }

    const validation = validateLogPayload(parsedBody)
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    console.error('Client error log:', JSON.stringify(validation.entry))
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('Error while logging client error:', error)
    return NextResponse.json({ error: 'Failed to log error' }, { status: 500 })
  }
}
