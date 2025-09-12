import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState } from 'react'
import { Logger } from '@/utils/logging'

// Helper function to extract user-friendly error messages
function extractErrorMessage(error: unknown): string {
  if (!error) return 'An unknown error occurred'
  
  // Handle common error patterns
  if (typeof error === 'string') return error
  
  const errObj = typeof error === 'object' && error !== null ? error as Record<string, unknown> : {}
  const message = typeof (errObj as { message?: unknown }).message === 'string' ? (errObj as { message: string }).message : undefined
  if (message) {
    if (message.includes('JSON')) return 'Invalid data format'
    if (message.includes('permission')) return 'You do not have permission to perform this action'
    return message
  }
  
  const error_description = typeof (errObj as { error_description?: unknown }).error_description === 'string' ? (errObj as { error_description: string }).error_description : undefined
  if (error_description) return error_description
  const details = typeof (errObj as { details?: unknown }).details === 'string' ? (errObj as { details: string }).details : undefined
  if (details) return details
  
  return 'An unexpected error occurred'
}

// Departments
export function useDepartments() {
  return useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from('departments')
          .select('*')
          .order('name')

        if (error) {
          Logger.error('Failed to fetch departments', error)
          throw new Error(extractErrorMessage(error))
        }
        return data
  } catch (err) {
        Logger.error('Exception in useDepartments', err)
        throw err
      }
    },
  })
}

// User Profile
export function useProfile() {
  const { user } = useAuth()
  
  return useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('No user')
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select(`
            id,
            name,
            department_id,
            departments!department_id (
              id,
              name,
              on_call_number,
              on_call_name
            )
          `)
          .eq('id', user.id)
          .single()

        if (error) {
          Logger.error('Failed to fetch profile', error)
          throw new Error(extractErrorMessage(error))
        }
        return data
  } catch (err) {
        Logger.error('Exception in useProfile', err)
        throw err
      }
    },
    enabled: !!user,
  })
}

// References sent by user with real-time updates
export function useSentReferences() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [realtimeEnabled, setRealtimeEnabled] = useState(false)
  
  const query = useQuery({
    queryKey: ['references', 'sent', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('No user')
      
      try {
        const { data, error } = await supabase
          .from('patient_references')
          .select(`
            id,
            patient_id,
            patient_name,
            provisional_diagnosis,
            admitted_dept,
            reason,
            status,
            created_at,
            from_user_id,
            to_department_id,
            departments:to_department_id (
              id,
              name,
              on_call_number,
              on_call_name
            )
          `)
          .eq('from_user_id', user.id)
          .order('created_at', { ascending: false })

        if (error) {
          Logger.error('Failed to fetch sent references', error)
          throw new Error(extractErrorMessage(error))
        }
        setRealtimeEnabled(true)
        return data
      } catch (err) {
        Logger.error('Exception in useSentReferences', err)
        throw err
      }
    },
    enabled: !!user,
  })

  // Set up real-time subscription
  useEffect(() => {
    if (!user || !realtimeEnabled) return

    const channel = supabase
      .channel('public:patient_references')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'patient_references',
          filter: `from_user_id=eq.${user.id}` 
        }, 
        () => {
          // Invalidate and refetch when data changes
          queryClient.invalidateQueries({ queryKey: ['references', 'sent', user.id] })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, realtimeEnabled, queryClient])

  return query
}

// References received by user's department with real-time updates
export function useReceivedReferences() {
  const { data: profile } = useProfile()
  const queryClient = useQueryClient()
  const [realtimeEnabled, setRealtimeEnabled] = useState(false)
  
  const query = useQuery({
    queryKey: ['references', 'received', profile?.department_id],
    queryFn: async () => {
      if (!profile?.department_id) throw new Error('No department')
      
      try {
        const { data, error } = await supabase
          .from('patient_references')
          .select(`
            id,
            patient_id,
            patient_name,
            provisional_diagnosis,
            admitted_dept,
            reason,
            status,
            created_at,
            from_user_id,
            to_department_id,
            departments:to_department_id (
              id,
              name,
              on_call_number,
              on_call_name
            ),
            from_user:from_user_id (
              id,
              name,
              phone_number,
              department_id,
              departments:department_id (
                id,
                name,
                on_call_number,
                on_call_name
              )
            )
          `)
          .eq('to_department_id', profile.department_id)
          .order('created_at', { ascending: false })

        if (error) {
          Logger.error('Failed to fetch received references', error)
          throw new Error(extractErrorMessage(error))
        }
        
        setRealtimeEnabled(true)
        return data
  } catch (err) {
        Logger.error('Exception in useReceivedReferences', err)
        throw err
      }
    },
    enabled: !!profile?.department_id,
  })

  // Set up real-time subscription
  useEffect(() => {
    if (!profile?.department_id || !realtimeEnabled) return

    const channel = supabase
      .channel('public:patient_references')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'patient_references',
          filter: `to_department_id=eq.${profile.department_id}` 
        }, 
        () => {
          // Invalidate and refetch when data changes
          queryClient.invalidateQueries({ queryKey: ['references', 'received', profile.department_id] })
          // Also invalidate unread count
          queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [profile?.department_id, realtimeEnabled, queryClient])

  return query
}

// Create reference mutation
export function useCreateReference() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (referenceData: {
      patient_id: string
      patient_name: string
      provisional_diagnosis: string
      admitted_dept: string
      reason: string
      to_department_id: number
    }) => {
      if (!user) throw new Error('Authentication required')
      
      try {
        const { data, error } = await supabase
          .from('patient_references')
          .insert({
            ...referenceData,
            from_user_id: user.id,
          })
          .select(`
            id,
            patient_id,
            patient_name,
            provisional_diagnosis,
            admitted_dept,
            reason,
            status,
            created_at,
            from_user_id,
            to_department_id,
            departments:to_department_id (
              id,
              name,
              on_call_number,
              on_call_name
            )
          `)
          .single()

        if (error) {
          Logger.error('Failed to create reference', error)
          throw new Error(extractErrorMessage(error))
        }
        
        return data
  } catch (err) {
        Logger.error('Exception in useCreateReference', err)
        throw err
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['references'] })
    },
  })
}

// Update reference status mutation
export function useUpdateReferenceStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      try {
        const { data, error } = await supabase
          .from('patient_references')
          .update({ status })
          .eq('id', id)
          .select()
          .single()

        if (error) {
          Logger.error('Failed to update reference status', error)
          throw new Error(extractErrorMessage(error))
        }
        
        return data
  } catch (err) {
        Logger.error('Exception in useUpdateReferenceStatus', err)
        throw err
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['references'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

// Search references
export function useSearchReferences(
  type: 'sent' | 'received',
  searchTerm: string,
  statusFilter?: string
) {
  const { user } = useAuth()
  const { data: profile } = useProfile()
  
  return useQuery({
    queryKey: ['references', 'search', type, searchTerm, statusFilter, user?.id, profile?.department_id],
    queryFn: async () => {
      if (!user) throw new Error('No user')
      if (type === 'received' && !profile?.department_id) throw new Error('No department')

      try {
        const baseSelect = `
          id, patient_id, patient_name, provisional_diagnosis, admitted_dept, reason, status, created_at, from_user_id, to_department_id,
          departments:to_department_id (id, name, on_call_number, on_call_name)
        `
        const receivedSelect = `
          ${baseSelect},
          from_user:from_user_id (id, name, phone_number, department_id, departments:department_id (id, name, on_call_number, on_call_name))
        `
        
        let query = supabase
          .from('patient_references')
          .select(type === 'received' ? receivedSelect : baseSelect)
          
        // Apply type filter
        if (type === 'sent') {
          query = query.eq('from_user_id', user.id)
        } else {
          query = query.eq('to_department_id', profile!.department_id)
        }
        
        // Apply status filter if provided
        if (statusFilter && statusFilter !== 'ALL') {
          query = query.eq('status', statusFilter)
        }
        
        // Apply search term to patient name or ID if provided
        if (searchTerm) {
          query = query.or(`patient_name.ilike.%${searchTerm}%,patient_id.ilike.%${searchTerm}%,provisional_diagnosis.ilike.%${searchTerm}%`)
        }
        
        // Order by created_at
        query = query.order('created_at', { ascending: false })
        
        const { data, error } = await query
        
        if (error) {
          Logger.error('Failed to search references', error)
          throw new Error(extractErrorMessage(error))
        }
        
        return data
  } catch (err) {
        Logger.error('Exception in useSearchReferences', err)
        throw err
      }
    },
    enabled: !!user && (type !== 'received' || !!profile?.department_id),
  })
}

// Notifications
export function useUnreadNotifications() {
  const { data: profile } = useProfile()
  const [count, setCount] = useState(0)
  
  const queryClient = useQueryClient()
  
  // Use React Query for consistency
  const query = useQuery({
    queryKey: ['notifications', 'unread', profile?.department_id],
    queryFn: async () => {
      if (!profile?.department_id) return { count: 0 }
      
      try {
  const { error, count } = await supabase
          .from('patient_references')
          .select('id', { count: 'exact' })
          .eq('to_department_id', profile.department_id)
          .eq('status', 'SENT')
        
        if (error) {
          Logger.error('Failed to fetch unread count', error)
          throw new Error(extractErrorMessage(error))
        }
        
        return { count: count || 0 }
  } catch (err) {
        Logger.error('Exception in useUnreadNotifications', err)
        throw err
      }
    },
    enabled: !!profile?.department_id,
    refetchInterval: 30000, // Refetch every 30 seconds
  })
  
  // Set the count state from the query result
  useEffect(() => {
    if (query.data) {
      setCount(query.data.count)
    }
  }, [query.data])
  
  // Set up real-time subscription
  useEffect(() => {
    if (!profile?.department_id) return
    
    const channel = supabase
      .channel('public:patient_references')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'patient_references',
          filter: `to_department_id=eq.${profile.department_id}` 
        }, 
        () => {
          queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] })
        }
      )
      .subscribe()
    
    return () => {
      supabase.removeChannel(channel)
    }
  }, [profile?.department_id, queryClient])
  
  return { count, ...query }
}

// Recent notifications for the department
export function useRecentNotifications(enabled = true) {
  const { data: profile } = useProfile()
  
  return useQuery({
    queryKey: ['notifications', 'recent', profile?.department_id],
    queryFn: async () => {
      if (!profile?.department_id) throw new Error('No department')
      
      try {
        const { data, error } = await supabase
          .from('patient_references')
          .select(`
            id,
            patient_id,
            patient_name,
            status,
            created_at,
            from_user:from_user_id (
              id,
              name
            )
          `)
          .eq('to_department_id', profile.department_id)
          .order('created_at', { ascending: false })
          .limit(5)

        if (error) {
          Logger.error('Failed to fetch recent notifications', error)
          throw new Error(extractErrorMessage(error))
        }
        
        return data
  } catch (err) {
        Logger.error('Exception in useRecentNotifications', err)
        throw err
      }
    },
    enabled: !!profile?.department_id && enabled,
    refetchInterval: enabled ? 30000 : false, // Refetch every 30 seconds when enabled
  })
}

// Get user profile by ID for contact purposes
export function useUserProfile(userId: string) {
  return useQuery({
    queryKey: ['user-profile', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user ID provided')
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select(`
            id,
            name,
            department_id,
            phone_number,
            departments:department_id (
              id,
              name,
              on_call_number,
              on_call_name
            )
          `)
          .eq('id', userId)
          .single()

        if (error) {
          Logger.error('Failed to fetch user profile', error)
          throw new Error(extractErrorMessage(error))
        }
        return data
  } catch (err) {
        Logger.error('Exception in useUserProfile', err)
        throw err
      }
    },
    enabled: !!userId,
  })
}

// Update department on-call information
export function useUpdateDepartmentOnCall() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ 
      departmentId, 
      onCallNumber, 
      onCallName 
    }: { 
      departmentId: number; 
      onCallNumber: string;
      onCallName?: string;
    }) => {
      try {
        console.log('useUpdateDepartmentOnCall called with:', { departmentId, onCallNumber, onCallName });
        
        // Validate inputs
        if (!departmentId || typeof departmentId !== 'number') {
          throw new Error('Invalid department ID');
        }
        
        if (!onCallNumber || typeof onCallNumber !== 'string' || onCallNumber.trim() === '') {
          throw new Error('Phone number cannot be empty');
        }
        
        // Clean the phone number (ensure it has + prefix if missing)
        let formattedNumber = onCallNumber.trim();
        if (!formattedNumber.startsWith('+')) {
          formattedNumber = '+' + formattedNumber.replace(/^\+/, '');
        }
        
        // Prepare update data with required on_call_number
        const updateData: { on_call_number: string; on_call_name?: string } = {
          on_call_number: formattedNumber
        };
        
        // Add on_call_name if provided
        if (onCallName !== undefined && onCallName !== null) {
          updateData.on_call_name = String(onCallName).trim();
        }
        
        console.log(`Updating department ${departmentId} with on-call info:`, updateData);
        
        const { data, error } = await supabase
          .from('departments')
          .update(updateData)
          .eq('id', departmentId)
          .select()
          .single()

        if (error) {
          console.error('Supabase error:', error);
          Logger.error('Failed to update department on-call information', error)
          throw new Error(extractErrorMessage(error))
        }
        
        console.log('Update successful:', data);
        return data
      } catch (err) {
        console.error('Exception in useUpdateDepartmentOnCall:', err);
        Logger.error('Exception in useUpdateDepartmentOnCall', err)
        throw err
      }
    },
    onSuccess: () => {
      // Invalidate all queries that might use department data
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      queryClient.invalidateQueries({ queryKey: ['references'] })
      queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })
}
