import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

export async function GET() {
  return NextResponse.json(
    { status: 'ok', timestamp: new Date().toISOString() },
    { status: 200, headers: NO_CACHE_HEADERS },
  )
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: NO_CACHE_HEADERS,
  })
}
