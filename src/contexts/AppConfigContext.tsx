'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

// Available themes
export type Theme = 'light' | 'dark' | 'system'

// App settings interface
interface AppSettings {
  theme: Theme
  animationsEnabled: boolean
  notificationsEnabled: boolean
  autoRefreshEnabled: boolean
  refreshInterval: number // in seconds
}

// AppConfig context interface
interface AppConfigContextType {
  settings: AppSettings
  updateSettings: (newSettings: Partial<AppSettings>) => void
  isDarkMode: boolean
}

// Default settings
const defaultSettings: AppSettings = {
  theme: 'system',
  animationsEnabled: true,
  notificationsEnabled: true,
  autoRefreshEnabled: true,
  refreshInterval: 30,
}

// Create context
const AppConfigContext = createContext<AppConfigContextType | undefined>(undefined)

// Provider component
export function AppConfigProvider({ children }: { children: ReactNode }) {
  // State for settings
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [isDarkMode, setIsDarkMode] = useState(false)
  
  // Load settings from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedSettings = localStorage.getItem('appSettings')
      if (storedSettings) {
        try {
          const parsedSettings = JSON.parse(storedSettings)
          setSettings(prev => ({ ...prev, ...parsedSettings }))
        } catch (error) {
          console.error('Failed to parse stored settings:', error)
        }
      }
    }
  }, [])
  
  // Update settings
  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings }
      
      // Store in localStorage only on client side
      if (typeof window !== 'undefined') {
        localStorage.setItem('appSettings', JSON.stringify(updated))
      }
      
      return updated
    })
  }
  
  // Handle theme changes and system preference
  useEffect(() => {
    const handleThemeChange = () => {
      if (settings.theme === 'system') {
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        setIsDarkMode(systemPrefersDark)
        document.documentElement.classList.toggle('dark', systemPrefersDark)
      } else {
        const isDark = settings.theme === 'dark'
        setIsDarkMode(isDark)
        document.documentElement.classList.toggle('dark', isDark)
      }
    }
    
    // Initial setup
    handleThemeChange()
    
    // Listen for system preference changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mediaQuery.addEventListener('change', handleThemeChange)
    
    return () => mediaQuery.removeEventListener('change', handleThemeChange)
  }, [settings.theme])
  
  return (
    <AppConfigContext.Provider value={{ settings, updateSettings, isDarkMode }}>
      {children}
    </AppConfigContext.Provider>
  )
}

// Hook for using the context
export function useAppConfig() {
  const context = useContext(AppConfigContext)
  if (context === undefined) {
    throw new Error('useAppConfig must be used within an AppConfigProvider')
  }
  return context
}
