'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { extractErrorMessage } from '@/utils/error-handling'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (
    email: string,
    password: string,
    name: string,
    departmentId: number,
    phoneNumber?: string,
  ) => Promise<{
    error: string | null
    data?: { user: User | null; session: Session | null }
  }>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
  clearError: () => void
  isSessionExpired: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function isExpiredSessionMessage(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('expired') ||
    lower.includes('invalid jwt') ||
    lower.includes('refresh token')
  )
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSessionExpired, setIsSessionExpired] = useState(false)
  const router = useRouter()
  const queryClient = useQueryClient()

  const clearError = useCallback(() => setError(null), [])

  const refreshSession = useCallback(async () => {
    try {
      setIsSessionExpired(false)
      const { data, error: refreshError } = await supabase.auth.refreshSession()
      if (refreshError) {
        const message = extractErrorMessage(refreshError)
        setError(message)
        if (isExpiredSessionMessage(refreshError.message)) {
          setIsSessionExpired(true)
        }
        return
      }

      setSession(data.session)
      setUser(data.session?.user ?? null)
    } catch (err: unknown) {
      setError(extractErrorMessage(err))
    }
  }, [])

  // Set up periodic session refresh (every 10 minutes)
  useEffect(() => {
    if (!session) return

    const refreshIntervalId = setInterval(() => {
      void refreshSession()
    }, 10 * 60 * 1000)

    return () => clearInterval(refreshIntervalId)
  }, [session, refreshSession])

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession }, error: sessionError }) => {
        if (!active) return
        if (sessionError) {
          setError(extractErrorMessage(sessionError))
        }
        setSession(initialSession)
        setUser(initialSession?.user ?? null)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(extractErrorMessage(err))
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setLoading(false)

      if (event === 'SIGNED_IN') {
        router.refresh()
      } else if (event === 'SIGNED_OUT') {
        queryClient.clear()
        router.push('/login')
      } else if (event === 'TOKEN_REFRESHED') {
        setIsSessionExpired(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [router, queryClient])

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      clearError()
      try {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (signInError) {
          const message = extractErrorMessage(signInError)
          setError(message)
          return { error: message }
        }

        setIsSessionExpired(false)
        return { error: null }
      } catch (err: unknown) {
        const message = extractErrorMessage(err)
        setError(message)
        return { error: message }
      }
    },
    [clearError],
  )

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name: string,
      departmentId: number,
      phoneNumber?: string,
    ) => {
      clearError()
      try {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              name: name.trim(),
              department_id: departmentId,
              phone_number: phoneNumber?.trim() || null,
            },
          },
        })

        if (signUpError) {
          const message = extractErrorMessage(signUpError)
          setError(message)
          return { error: message }
        }

        return { error: null, data }
      } catch (err: unknown) {
        const message = extractErrorMessage(err)
        setError(message)
        return { error: message }
      }
    },
    [clearError],
  )

  const signOut = useCallback(async () => {
    clearError()
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) {
        setError(extractErrorMessage(signOutError))
        return
      }
      queryClient.clear()
    } catch (err: unknown) {
      setError(extractErrorMessage(err))
    }
  }, [clearError, queryClient])

  const value: AuthContextType = {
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
