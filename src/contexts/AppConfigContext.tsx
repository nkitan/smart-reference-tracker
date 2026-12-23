'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

// App settings interface (theme is managed separately by ThemeProvider)
export interface AppSettings {
  animationsEnabled: boolean
  notificationsEnabled: boolean
  autoRefreshEnabled: boolean
  refreshInterval: number // in seconds
}

// AppConfig context interface
interface AppConfigContextType {
  settings: AppSettings
  updateSettings: (newSettings: Partial<AppSettings>) => void
}

// Default settings
const defaultSettings: AppSettings = {
  animationsEnabled: true,
  notificationsEnabled: true,
  autoRefreshEnabled: true,
  refreshInterval: 30,
}

const MIN_REFRESH_INTERVAL = 5
const MAX_REFRESH_INTERVAL = 3600

function sanitizeSettings(input: unknown): Partial<AppSettings> {
  if (typeof input !== 'object' || input === null) return {}
  const candidate = input as Record<string, unknown>
  const result: Partial<AppSettings> = {}

  if (typeof candidate.animationsEnabled === 'boolean') {
    result.animationsEnabled = candidate.animationsEnabled
  }
  if (typeof candidate.notificationsEnabled === 'boolean') {
    result.notificationsEnabled = candidate.notificationsEnabled
  }
  if (typeof candidate.autoRefreshEnabled === 'boolean') {
    result.autoRefreshEnabled = candidate.autoRefreshEnabled
  }
  if (
    typeof candidate.refreshInterval === 'number' &&
    Number.isFinite(candidate.refreshInterval) &&
    candidate.refreshInterval >= MIN_REFRESH_INTERVAL &&
    candidate.refreshInterval <= MAX_REFRESH_INTERVAL
  ) {
    result.refreshInterval = Math.round(candidate.refreshInterval)
  }

  return result
}

// Create context
const AppConfigContext = createContext<AppConfigContextType | undefined>(undefined)

// Provider component
export function AppConfigProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [hydrated, setHydrated] = useState(false)

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const storedSettings = localStorage.getItem('appSettings')
      if (storedSettings) {
        const parsedSettings: unknown = JSON.parse(storedSettings)
        const validSettings = sanitizeSettings(parsedSettings)
        setSettings((prev) => ({ ...prev, ...validSettings }))
      }
    } catch (error) {
      console.error('Failed to parse stored settings:', error)
    } finally {
      setHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem('appSettings', JSON.stringify(settings))
    } catch (error) {
      console.error('Failed to store app settings:', error)
    }
  }, [settings, hydrated])

  // Update settings
  const updateSettings = useCallback((newSettings: Partial<AppSettings>) => {
    const validSettings = sanitizeSettings(newSettings)
    setSettings((prev) => ({ ...prev, ...validSettings }))
  }, [])

  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings])

  return <AppConfigContext.Provider value={value}>{children}</AppConfigContext.Provider>
}

// Hook for using the context
export function useAppConfig() {
  const context = useContext(AppConfigContext)
  if (context === undefined) {
    throw new Error('useAppConfig must be used within an AppConfigProvider')
  }
  return context
}
