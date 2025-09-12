'use client'

import { createContext, useContext, useEffect, useState } from 'react'

interface NetworkContextType {
  isOnline: boolean
  lastOnlineAt: Date | null
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(true)
  const [lastOnlineAt, setLastOnlineAt] = useState<Date | null>(new Date())

  useEffect(() => {
    // Set up online/offline event listeners
    const handleOnline = () => {
      setIsOnline(true)
      setLastOnlineAt(new Date())
    }
    const handleOffline = () => setIsOnline(false)

    // Initialize with current online status
    setIsOnline(navigator.onLine)
    
    // Check connection by making a lightweight request periodically
    const checkConnection = async () => {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000)
        
        const response = await fetch('/api/health', {
          method: 'HEAD',
          signal: controller.signal,
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
          },
        })
        
        clearTimeout(timeoutId)
        
        if (response.ok && !isOnline) {
          setIsOnline(true)
          setLastOnlineAt(new Date())
        }
  } catch {
        if (isOnline) {
          setIsOnline(false)
        }
      }
    }

    // Add event listeners
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    // Run periodic check (every 30 seconds)
    const intervalId = setInterval(checkConnection, 30000)

    // Cleanup on unmount
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(intervalId)
    }
  }, [isOnline])

  return (
    <NetworkContext.Provider value={{ isOnline, lastOnlineAt }}>
      {children}
    </NetworkContext.Provider>
  )
}

export function useNetwork() {
  const context = useContext(NetworkContext)
  if (context === undefined) {
    throw new Error('useNetwork must be used within a NetworkProvider')
  }
  return context
}
