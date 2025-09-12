'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'dark' | 'light' | 'system'

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
}

type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeProviderContext = createContext<ThemeProviderState | undefined>(undefined)

export function ThemeProvider({
  children,
  defaultTheme = 'system',
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(defaultTheme)
  const [mounted, setMounted] = useState(false)

  // Function to update the theme
  const applyTheme = (newTheme: Theme) => {
    const root = document.documentElement
    const isDark = 
      newTheme === 'dark' || 
      (newTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

    // Remove old classes
    root.classList.remove('light', 'dark')
    
    // Add appropriate class
    root.classList.add(isDark ? 'dark' : 'light')
    
    // Store the theme preference
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme', newTheme)
    }
  }

  // Set the theme after the component is mounted to avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
    
    // Get stored theme from localStorage
    const storedTheme = localStorage.getItem('theme') as Theme | null
    if (storedTheme && (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system')) {
      setTheme(storedTheme)
      applyTheme(storedTheme)
    } else {
      // No stored theme, use default
      setTheme(defaultTheme)
      applyTheme(defaultTheme)
    }
  }, [defaultTheme])

  // Update the theme when it changes
  useEffect(() => {
    if (mounted) {
      applyTheme(theme)
    }
  }, [theme, mounted])

  // Listen for system theme changes
  useEffect(() => {
    if (!mounted) return
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system')
      }
    }
    
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme, mounted])

  // Listen for theme changes from the ThemeToggle component
  useEffect(() => {
    if (!mounted) return
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'theme' && e.newValue) {
        setTheme(e.newValue as Theme)
      }
    }
    
    window.addEventListener('storage', handleStorageChange)
    
    // Also check for direct localStorage changes
    const checkTheme = () => {
      const storedTheme = localStorage.getItem('theme') as Theme | null
      if (storedTheme && storedTheme !== theme) {
        setTheme(storedTheme)
      }
    }
    
    // Check periodically (throttled)
    const interval = setInterval(checkTheme, 1000)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(interval)
    }
  }, [mounted, theme, setTheme])

  const value = {
    theme,
    setTheme: (newTheme: Theme) => {
      setTheme(newTheme)
    }
  }

  // Don't render anything until mounted to prevent hydration mismatch
  if (!mounted) {
    return <>{children}</>
  }

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }

  return context
}