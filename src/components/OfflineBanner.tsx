'use client'

import { useNetwork } from '@/contexts/NetworkContext'
import { WifiOff, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'

export function OfflineBanner() {
  const { isOnline, lastOnlineAt } = useNetwork()
  const [showBanner, setShowBanner] = useState(false)
  const [timeDisplay, setTimeDisplay] = useState<string>('')
  
  // Update the "last online" time display every minute
  useEffect(() => {
    if (!isOnline && lastOnlineAt) {
      const updateTimeDisplay = () => {
        setTimeDisplay(formatDistanceToNow(lastOnlineAt, { addSuffix: true }))
      }
      
      // Initial update
      updateTimeDisplay()
      
      // Set up interval for updates
      const intervalId = setInterval(updateTimeDisplay, 60000) // every minute
      
      return () => clearInterval(intervalId)
    }
  }, [isOnline, lastOnlineAt])
  
  // Add a slight delay before showing/hiding the banner to prevent flashing
  useEffect(() => {
    let timer: NodeJS.Timeout
    
    if (!isOnline) {
      // Show immediately when going offline
      setShowBanner(true)
    } else if (isOnline && showBanner) {
      // Add a slight delay when going back online
      timer = setTimeout(() => {
        setShowBanner(false)
      }, 2000)
    }
    
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [isOnline, showBanner])
  
  if (!showBanner) return null
  
  return (
    <div className={`bg-amber-500 text-white fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ${isOnline ? '-translate-y-0' : ''}`}>
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
        <div className="flex items-center">
          <WifiOff className="h-5 w-5 mr-2" />
          <span className="font-medium">You are currently offline</span>
        </div>
        <div className="flex items-center text-sm">
          {isOnline ? (
            <span>Reconnected!</span>
          ) : (
            <>
              {lastOnlineAt && (
                <div className="flex items-center mr-2">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>Last online: {timeDisplay}</span>
                </div>
              )}
              <span>Changes will sync when you reconnect</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
