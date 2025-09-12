'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { User, Session, AuthError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ error?: string | AuthError | null }>
  signUp: (email: string, password: string, name: string, departmentId: number, phoneNumber?: string) => Promise<{ error?: string | AuthError | null, data?: { user: User | null; session: Session | null } }>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
  clearError: () => void
  isSessionExpired: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSessionExpired, setIsSessionExpired] = useState(false)
  const router = useRouter()

  // Clear error state
  const clearError = () => setError(null)

  // Function to refresh the session
  const refreshSession = async () => {
    try {
      setIsSessionExpired(false)
      const { data, error } = await supabase.auth.refreshSession()
      if (error) {
        console.error('Session refresh error:', error)
        setError(error.message)
        
        // Check if this is an expired session
        if (error.message.includes('expired') || error.message.includes('invalid')) {
          setIsSessionExpired(true)
        }
        return
      }
      
      setSession(data.session)
      setUser(data.session?.user ?? null)
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err ? (err as { message?: string }).message || 'Session refresh failed' : 'Session refresh failed'
      console.error('Session refresh exception:', err)
      setError(message)
    }
  }

  // Set up periodic session refresh (every 10 minutes)
  useEffect(() => {
    if (session) {
      const refreshIntervalId = setInterval(() => {
        refreshSession()
      }, 10 * 60 * 1000) // 10 minutes
      
      return () => clearInterval(refreshIntervalId)
    }
  }, [session])

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Get session error:', error)
        setError(error.message)
      }
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
      
      // Route to appropriate page based on auth state
      if (event === 'SIGNED_IN') {
        router.refresh()
      } else if (event === 'SIGNED_OUT') {
        router.push('/login')
      } else if (event === 'TOKEN_REFRESHED') {
        setIsSessionExpired(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [router])

  const signIn = async (email: string, password: string) => {
    clearError()
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      
      if (error) {
        setError(error.message)
        return { error }
      }
      
      setIsSessionExpired(false)
      return { error: null }
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err ? (err as { message?: string }).message || 'Sign in failed' : 'Sign in failed'
      setError(message)
      return { error: message }
    }
  }

  const signUp = async (email: string, password: string, name: string, departmentId: number, phoneNumber?: string) => {
    clearError()
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            department_id: departmentId,
            phone_number: phoneNumber || null,
          },
        },
      })

      if (error) {
        setError(error.message)
        return { error }
      }
      
      return { error: null, data }
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err ? (err as { message?: string }).message || 'Sign up failed' : 'Sign up failed'
      setError(message)
      return { error: message }
    }
  }

  const signOut = async () => {
    clearError()
    try {
      await supabase.auth.signOut()
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err ? (err as { message?: string }).message || 'Sign out failed' : 'Sign out failed'
      setError(message)
    }
  }

  const value = {
    user,
    session,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    refreshSession,
    clearError,
    isSessionExpired,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
