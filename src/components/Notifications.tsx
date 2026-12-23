'use client'

import { useEffect, useRef } from 'react'
import { useUnreadNotifications, useRecentNotifications } from '@/hooks/useSupabase'
import { Bell, X, Clock, Check, ExternalLink, AlertCircle } from 'lucide-react'
import { formatRelativeTime } from '@/utils/format'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import type { ReferenceStatus } from '@/types'

interface NotificationBellProps {
  onClick: () => void
  isOpen?: boolean
}

export function NotificationBell({ onClick, isOpen = false }: NotificationBellProps) {
  const { count } = useUnreadNotifications()

  return (
    <button
      type="button"
      className="relative p-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full"
      onClick={onClick}
      aria-label={`${count} unread notification${count !== 1 ? 's' : ''}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
    >
      <Bell className="h-6 w-6" />
      {count > 0 && (
        <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}

interface NotificationPanelProps {
  isOpen: boolean
  onClose: () => void
  onViewAll: () => void
}

interface SenderEntity {
  name?: string
}

interface NotificationLike {
  id: number
  patient_name: string
  status: ReferenceStatus
  created_at: string
  from_user?: SenderEntity | SenderEntity[]
  profiles?: SenderEntity | SenderEntity[]
}

export function NotificationPanel({ isOpen, onClose, onViewAll }: NotificationPanelProps) {
  const {
    data: notifications,
    isLoading,
    isError,
    refetch,
  } = useRecentNotifications(isOpen)
  const panelRef = useRef<HTMLDivElement>(null)

  // Close panel when clicking outside
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        const target = event.target as Element
        if (!target.closest('[aria-label*="notification"]')) {
          onClose()
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const getStatusIcon = (status: ReferenceStatus) => {
    switch (status) {
      case 'ACKNOWLEDGED':
      case 'COMPLETE':
        return <Check className="h-5 w-5 text-green-600" />
      case 'SEEN':
        return <Check className="h-5 w-5 text-blue-600" />
      case 'SENT':
      default:
        return <Clock className="h-5 w-5 text-blue-600" />
    }
  }

  const getStatusColor = (status: ReferenceStatus) => {
    switch (status) {
      case 'ACKNOWLEDGED':
      case 'COMPLETE':
        return 'bg-green-100 dark:bg-green-900/30'
      case 'SEEN':
      case 'SENT':
      default:
        return 'bg-blue-100 dark:bg-blue-900/30'
    }
  }

  const getSenderName = (notification: NotificationLike): string => {
    const from = notification.from_user ?? notification.profiles
    if (!from) return 'Unknown doctor'
    const entity = Array.isArray(from) ? from[0] : from
    return entity?.name || 'Unknown doctor'
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Notifications"
      className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-800 rounded-md shadow-lg overflow-hidden z-40 border border-gray-200 dark:border-gray-700"
    >
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Notifications</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
            aria-label="Close notifications"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="py-2 max-h-[calc(100vh-15rem)] sm:max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="p-8" role="status">
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
            <p className="text-center mt-4 text-sm text-gray-500 dark:text-gray-400">
              Loading notifications...
            </p>
          </div>
        ) : isError ? (
          <div className="p-6 text-center" role="alert">
            <AlertCircle className="h-6 w-6 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
              Failed to load notifications.
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : notifications && notifications.length > 0 ? (
          <div>
            {(notifications as NotificationLike[]).map((notification) => (
              <div
                key={notification.id}
                className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
              >
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-0.5">
                    <div className={`${getStatusColor(notification.status)} p-2 rounded-full`}>
                      {getStatusIcon(notification.status)}
                    </div>
                  </div>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Patient: {notification.patient_name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                      From: {getSenderName(notification)}
                    </p>
                    <div className="mt-1 flex items-center">
                      <Badge
                        variant={notification.status === 'ACKNOWLEDGED' ? 'success' : 'default'}
                      >
                        {notification.status}
                      </Badge>
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                        {formatRelativeTime(notification.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8">
            <div className="bg-blue-50 dark:bg-blue-900/30 rounded-full p-3">
              <Bell className="h-6 w-6 text-blue-500" />
            </div>
            <p className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
              No new notifications
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 text-center">
              References sent to your department will appear here
            </p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <button
          type="button"
          onClick={onViewAll}
          className="w-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center"
        >
          <span>View all references</span>
          <ExternalLink className="h-4 w-4 ml-2" />
        </button>
      </div>
    </div>
  )
}
