/**
 * API endpoint for client-side error logging
 */
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const errorData = await request.json()
    
    // In a production app, this is where you would:
    // 1. Validate the error data
    // 2. Store it in a database or send to an error tracking service
    // 3. Potentially alert developers for critical errors
    
    // For now, we just log it to the server console
    console.error('Client Error:', JSON.stringify(errorData, null, 2))
    
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    // Even error logging can fail
    console.error('Error while logging client error:', error)
    return NextResponse.json(
      { error: 'Failed to log error' },
      { status: 500 }
    )
  }
}
