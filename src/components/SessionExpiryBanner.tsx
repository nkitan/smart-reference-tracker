'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './ui/Button'

export function SessionExpiryBanner() {
  const { isSessionExpired, refreshSession, signOut } = useAuth()
  const [visible, setVisible] = useState(false)
  const [countdown, setCountdown] = useState(60)

  useEffect(() => {
    if (isSessionExpired) {
      setVisible(true)
      setCountdown(60)
    } else {
      setVisible(false)
    }
  }, [isSessionExpired])

  // Countdown timer when session is expired
  useEffect(() => {
    if (!visible) return

    const intervalId = window.setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [visible])

  // Auto sign out when countdown reaches 0
  useEffect(() => {
    if (visible && countdown === 0) {
      setVisible(false)
      void signOut()
    }
  }, [visible, countdown, signOut])

  const handleRefresh = async () => {
    await refreshSession()
  }

  if (!visible) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-red-600 text-white z-50 shadow-lg" role="alert">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between">
        <div className="flex items-center mb-2 sm:mb-0">
          <AlertCircle className="h-5 w-5 mr-2" />
          <span className="font-medium">Your session has expired</span>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm">
            Auto sign-out in {countdown} {countdown === 1 ? 'second' : 'seconds'}
          </span>
          <Button
            onClick={handleRefresh}
            className="bg-white text-red-600 hover:bg-gray-100 flex items-center"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh Session
          </Button>
        </div>
      </div>
    </div>
  )
}
