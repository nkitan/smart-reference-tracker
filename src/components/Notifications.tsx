'use client'

import { useEffect, useRef } from 'react'
import { useUnreadNotifications, useRecentNotifications } from '@/hooks/useSupabase'
import { Bell, X, Clock, Check, ExternalLink } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { Badge } from './ui/Badge'
import { ReferenceStatus } from '@/types'

interface NotificationBellProps {
  onClick: () => void
}

export function NotificationBell({ onClick }: NotificationBellProps) {
  const { count } = useUnreadNotifications()
  
  return (
    <button 
      className="relative p-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full"
      onClick={onClick}
      aria-label={`${count} unread notification${count !== 1 ? 's' : ''}`}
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

export function NotificationPanel({ isOpen, onClose, onViewAll }: NotificationPanelProps) {
  const { data: notifications, isLoading, refetch } = useRecentNotifications(isOpen)
  const panelRef = useRef<HTMLDivElement>(null)
  
  // Close panel when clicking outside
  useEffect(() => {
    if (!isOpen) return
    
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        // Make sure we're not clicking the notification bell
        const target = event.target as Element
        if (!target.closest('[aria-label*="notification"]')) {
          onClose()
        }
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])
  
  // Refresh notifications every 30 seconds when panel is open
  useEffect(() => {
    if (!isOpen) return
    
    const interval = setInterval(() => {
      refetch()
    }, 30000)
    
    return () => clearInterval(interval)
  }, [isOpen, refetch])
  
  if (!isOpen) return null
  
  const getStatusIcon = (status: ReferenceStatus) => {
    switch (status) {
      case 'SENT':
        return <Clock className="h-5 w-5 text-blue-600" />
      case 'SEEN':
        return <Check className="h-5 w-5 text-blue-600" />
      case 'ACKNOWLEDGED':
        return <Check className="h-5 w-5 text-green-600" />
      default:
        return <Clock className="h-5 w-5 text-blue-600" />
    }
  }
  
  const getStatusColor = (status: ReferenceStatus) => {
    switch (status) {
      case 'SENT':
        return 'bg-blue-100'
      case 'SEEN':
        return 'bg-blue-100'
      case 'ACKNOWLEDGED':
        return 'bg-green-100'
      default:
        return 'bg-blue-100'
    }
  }

  type SenderEntity = { name?: string }
  interface NotificationLike {
    from_user?: SenderEntity | SenderEntity[]
    profiles?: SenderEntity | SenderEntity[]
  }
  const getSenderName = (notification: NotificationLike): string => {
    const from = notification.from_user
    if (from) {
      if (Array.isArray(from)) return from[0]?.name || 'Unknown doctor'
      return from.name || 'Unknown doctor'
    }
    const prof = notification.profiles
    if (prof) {
      if (Array.isArray(prof)) return prof[0]?.name || 'Unknown doctor'
      return prof.name || 'Unknown doctor'
    }
    return 'Unknown doctor'
  }
  
  return (
    <div 
      ref={panelRef}
      className="fixed top-16 right-4 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-md shadow-lg overflow-hidden z-20 border border-gray-200 md:absolute md:top-auto md:right-0 md:mt-2"
    >
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Notifications</h3>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200"
            aria-label="Close notifications"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      
      <div className="py-2 max-h-[calc(100vh-15rem)] md:max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="p-8">
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
            <p className="text-center mt-4 text-sm text-gray-500">
              Loading notifications...
            </p>
          </div>
        ) : notifications && notifications.length > 0 ? (
          <div>
            {notifications.map((notification) => (
              <div key={notification.id} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0">
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-0.5">
                    <div className={`${getStatusColor(notification.status)} p-2 rounded-full`}>
                      {getStatusIcon(notification.status)}
                    </div>
                  </div>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      Patient: {notification.patient_name}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">From: {getSenderName(notification)}</p>
                    <div className="mt-1 flex items-center">
                      <Badge variant={notification.status === 'ACKNOWLEDGED' ? 'success' : 'default'}>
                        {notification.status}
                      </Badge>
                      <span className="text-xs text-gray-500 ml-2">
                        {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8">
            <div className="bg-blue-50 rounded-full p-3">
              <Bell className="h-6 w-6 text-blue-500" />
            </div>
            <p className="mt-4 text-center text-sm text-gray-500">
              No new notifications
            </p>
            <p className="text-xs text-gray-400 mt-1 text-center">
              References sent to your department will appear here
            </p>
          </div>
        )}
      </div>
      
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <button
          onClick={onViewAll}
          className="w-full bg-blue-50 text-blue-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-100 transition-colors flex items-center justify-center"
        >
          <span>View all references</span>
          <ExternalLink className="h-4 w-4 ml-2" />
        </button>
      </div>
    </div>
  )
}
