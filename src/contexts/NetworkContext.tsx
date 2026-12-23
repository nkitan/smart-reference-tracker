'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'

interface NetworkContextType {
  isOnline: boolean
  lastOnlineAt: Date | null
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(true)
  const [lastOnlineAt, setLastOnlineAt] = useState<Date | null>(null)
  const isOnlineRef = useRef(true)
  const lastOnlineRef = useRef<Date | null>(null)

  useEffect(() => {
    let cancelled = false
    lastOnlineRef.current = new Date()
    isOnlineRef.current = navigator.onLine
    setIsOnline(navigator.onLine)
    if (navigator.onLine) {
      setLastOnlineAt(lastOnlineRef.current)
    }

    const updateOnlineStatus = (online: boolean) => {
      if (cancelled || isOnlineRef.current === online) return
      isOnlineRef.current = online
      setIsOnline(online)
      if (online) {
        const now = new Date()
        lastOnlineRef.current = now
        setLastOnlineAt(now)
      } else {
        setLastOnlineAt(lastOnlineRef.current)
      }
    }

    const handleOnline = () => updateOnlineStatus(true)
    const handleOffline = () => updateOnlineStatus(false)

    const checkConnection = async () => {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)

      try {
        const response = await fetch('/api/health', {
          method: 'HEAD',
          cache: 'no-store',
          signal: controller.signal,
        })
        if (response.ok) {
          lastOnlineRef.current = new Date()
          updateOnlineStatus(true)
        } else {
          updateOnlineStatus(false)
        }
      } catch {
        updateOnlineStatus(false)
      } finally {
        clearTimeout(timeoutId)
      }
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    if (navigator.onLine) {
      void checkConnection()
    }

    const intervalId = setInterval(() => {
      void checkConnection()
    }, 30000)

    return () => {
      cancelled = true
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(intervalId)
    }
  }, [])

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
