'use client'

import { useNetwork } from '@/contexts/NetworkContext'
import { Wifi, WifiOff, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatRelativeTime } from '@/utils/format'

export function OfflineBanner() {
  const { isOnline, lastOnlineAt } = useNetwork()
  const [showBanner, setShowBanner] = useState(false)

  // Add a slight delay before hiding the banner on reconnect to prevent flashing.
  useEffect(() => {
    if (!isOnline) {
      setShowBanner(true)
      return
    }

    if (!showBanner) return

    const timer = window.setTimeout(() => {
      setShowBanner(false)
    }, 2000)

    return () => window.clearTimeout(timer)
  }, [isOnline, showBanner])

  if (!showBanner) return null

  return (
    <div
      className={`${
        isOnline ? 'bg-green-600' : 'bg-amber-500'
      } text-white fixed top-0 left-0 right-0 z-50`}
      role="status"
      aria-live="polite"
    >
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
        <div className="flex items-center">
          {isOnline ? (
            <Wifi className="h-5 w-5 mr-2" />
          ) : (
            <WifiOff className="h-5 w-5 mr-2" />
          )}
          <span className="font-medium">
            {isOnline ? 'Back online' : 'You are currently offline'}
          </span>
        </div>
        <div className="flex items-center text-sm">
          {isOnline ? (
            <span>Connection restored</span>
          ) : (
            <>
              {lastOnlineAt && (
                <div className="flex items-center mr-2">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>Last online: {formatRelativeTime(lastOnlineAt)}</span>
                </div>
              )}
              <span className="hidden sm:inline">Changes will sync when you reconnect</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
