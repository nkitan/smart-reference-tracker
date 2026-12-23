import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useRef } from 'react'
import { Logger } from '@/utils/logging'
import { extractErrorMessage } from '@/utils/error-handling'
import { buildReferenceSearchFilter } from '@/utils/search'
import { isValidReferenceStatus } from '@/utils/validation'
import { normalizePhoneNumber } from '@/utils/whatsapp'
import type { CreateReferenceData, ReferenceStatus } from '@/types'

/**
 * Subscribes to postgres_changes for patient_references and calls onEvent for
 * every change. Each hook uses a unique channel name so subscriptions do not
 * collide or remove each other.
 */
function useReferenceRealtime(
  channelName: string | null,
  filter: string | null,
  onEvent: () => void,
): void {
  const callbackRef = useRef(onEvent)

  useEffect(() => {
    callbackRef.current = onEvent
  }, [onEvent])

  useEffect(() => {
    if (!channelName || !filter) return

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'patient_references',
          filter,
        },
        () => {
          callbackRef.current()
        },
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          Logger.warn('Realtime subscription error', { channelName, status })
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [channelName, filter])
}

function invalidateReferenceQueries(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: ['references'] })
}

function invalidateNotificationQueries(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: ['notifications'] })
}

// Departments
export function useDepartments() {
  return useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const { data, error } = await supabase.from('departments').select('*').order('name')

      if (error) {
        Logger.error('Failed to fetch departments', error)
        throw new Error(extractErrorMessage(error))
      }
      return data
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

      const { data, error } = await supabase
        .from('profiles')
        .select(
          `
            id,
            name,
            department_id,
            phone_number,
            departments!department_id (
              id,
              name,
              on_call_number,
              on_call_name
            )
          `,
        )
        .eq('id', user.id)
        .single()

      if (error) {
        Logger.error('Failed to fetch profile', error)
        throw new Error(extractErrorMessage(error))
      }
      return data
    },
    enabled: !!user,
  })
}

// References sent by user with real-time updates
export function useSentReferences() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['references', 'sent', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('No user')

      const { data, error } = await supabase
        .from('patient_references')
        .select(
          `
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
          `,
        )
        .eq('from_user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        Logger.error('Failed to fetch sent references', error)
        throw new Error(extractErrorMessage(error))
      }
      return data
    },
    enabled: !!user,
  })

  useReferenceRealtime(
    user ? `sent-references-${user.id}` : null,
    user ? `from_user_id=eq.${user.id}` : null,
    () => {
      void queryClient.invalidateQueries({ queryKey: ['references', 'sent', user?.id] })
    },
  )

  return query
}

// References received by user's department with real-time updates
export function useReceivedReferences() {
  const { data: profile } = useProfile()
  const queryClient = useQueryClient()
  const departmentId = profile?.department_id

  const query = useQuery({
    queryKey: ['references', 'received', departmentId],
    queryFn: async () => {
      if (!departmentId) throw new Error('No department')

      const { data, error } = await supabase
        .from('patient_references')
        .select(
          `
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
          `,
        )
        .eq('to_department_id', departmentId)
        .order('created_at', { ascending: false })

      if (error) {
        Logger.error('Failed to fetch received references', error)
        throw new Error(extractErrorMessage(error))
      }
      return data
    },
    enabled: !!departmentId,
  })

  useReferenceRealtime(
    departmentId ? `received-references-${departmentId}` : null,
    departmentId ? `to_department_id=eq.${departmentId}` : null,
    () => {
      void queryClient.invalidateQueries({ queryKey: ['references', 'received', departmentId] })
      invalidateNotificationQueries(queryClient)
    },
  )

  return query
}

// Create reference mutation
export function useCreateReference() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (referenceData: CreateReferenceData) => {
      if (!user) throw new Error('Authentication required')

      if (!Number.isInteger(referenceData.to_department_id) || referenceData.to_department_id <= 0) {
        throw new Error('Please select a valid department')
      }

      const payload: CreateReferenceData = {
        patient_id: referenceData.patient_id.trim(),
        patient_name: referenceData.patient_name.trim(),
        provisional_diagnosis: referenceData.provisional_diagnosis.trim(),
        admitted_dept: referenceData.admitted_dept.trim(),
        reason: referenceData.reason.trim(),
        to_department_id: referenceData.to_department_id,
      }

      if (Object.values(payload).some((value) => value === '')) {
        throw new Error('Please fill in all required fields')
      }

      const { data, error } = await supabase
        .from('patient_references')
        .insert({
          ...payload,
          from_user_id: user.id,
        })
        .select(
          `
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
          `,
        )
        .single()

      if (error) {
        Logger.error('Failed to create reference', error)
        throw new Error(extractErrorMessage(error))
      }

      return data
    },
    onSuccess: () => {
      invalidateReferenceQueries(queryClient)
      invalidateNotificationQueries(queryClient)
    },
  })
}

// Update reference status mutation
export function useUpdateReferenceStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: ReferenceStatus }) => {
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid reference ID')
      }
      if (!isValidReferenceStatus(status)) {
        throw new Error('Invalid reference status')
      }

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
    },
    onSuccess: () => {
      invalidateReferenceQueries(queryClient)
      invalidateNotificationQueries(queryClient)
    },
  })
}

// Search references
export function useSearchReferences(
  type: 'sent' | 'received',
  searchTerm: string,
  statusFilter?: string,
) {
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const departmentId = profile?.department_id
  const searchFilter = buildReferenceSearchFilter(searchTerm)

  return useQuery({
    queryKey: [
      'references',
      'search',
      type,
      searchFilter,
      statusFilter,
      user?.id,
      departmentId,
    ],
    queryFn: async () => {
      if (!user) throw new Error('No user')
      if (type === 'received' && !departmentId) throw new Error('No department')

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

      if (type === 'sent') {
        query = query.eq('from_user_id', user.id)
      } else {
        query = query.eq('to_department_id', departmentId!)
      }

      if (statusFilter && statusFilter !== 'ALL') {
        if (!isValidReferenceStatus(statusFilter)) {
          throw new Error('Invalid reference status filter')
        }
        query = query.eq('status', statusFilter)
      }

      if (searchFilter) {
        query = query.or(searchFilter)
      }

      query = query.order('created_at', { ascending: false })

      const { data, error } = await query

      if (error) {
        Logger.error('Failed to search references', error)
        throw new Error(extractErrorMessage(error))
      }

      return data
    },
    enabled: !!user && (type !== 'received' || !!departmentId),
  })
}

// Notifications
export function useUnreadNotifications() {
  const { data: profile } = useProfile()
  const departmentId = profile?.department_id
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['notifications', 'unread', departmentId],
    queryFn: async () => {
      if (!departmentId) return { count: 0 }

      const { error, count } = await supabase
        .from('patient_references')
        .select('id', { count: 'exact', head: true })
        .eq('to_department_id', departmentId)
        .eq('status', 'SENT')

      if (error) {
        Logger.error('Failed to fetch unread count', error)
        throw new Error(extractErrorMessage(error))
      }

      return { count: count ?? 0 }
    },
    enabled: !!departmentId,
    refetchInterval: 30000,
  })

  useReferenceRealtime(
    departmentId ? `unread-notifications-${departmentId}` : null,
    departmentId ? `to_department_id=eq.${departmentId}` : null,
    () => {
      invalidateNotificationQueries(queryClient)
    },
  )

  return { ...query, count: query.data?.count ?? 0 }
}

// Recent notifications for the department
export function useRecentNotifications(enabled = true) {
  const { data: profile } = useProfile()
  const departmentId = profile?.department_id

  return useQuery({
    queryKey: ['notifications', 'recent', departmentId],
    queryFn: async () => {
      if (!departmentId) throw new Error('No department')

      const { data, error } = await supabase
        .from('patient_references')
        .select(
          `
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
            from_user:from_user_id (
              id,
              name
            )
          `,
        )
        .eq('to_department_id', departmentId)
        .order('created_at', { ascending: false })
        .limit(5)

      if (error) {
        Logger.error('Failed to fetch recent notifications', error)
        throw new Error(extractErrorMessage(error))
      }

      return data
    },
    enabled: !!departmentId && enabled,
    refetchInterval: enabled ? 30000 : false,
  })
}

// Get user profile by ID for contact purposes
export function useUserProfile(userId: string) {
  return useQuery({
    queryKey: ['user-profile', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user ID provided')

      const { data, error } = await supabase
        .from('profiles')
        .select(
          `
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
          `,
        )
        .eq('id', userId)
        .single()

      if (error) {
        Logger.error('Failed to fetch user profile', error)
        throw new Error(extractErrorMessage(error))
      }
      return data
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
      onCallName,
    }: {
      departmentId: number
      onCallNumber: string
      onCallName?: string
    }) => {
      if (!Number.isInteger(departmentId) || departmentId <= 0) {
        throw new Error('Invalid department ID')
      }

      const normalizedNumber = normalizePhoneNumber(onCallNumber)
      if (!normalizedNumber) {
        throw new Error(
          'Phone number must contain 8 to 15 digits with an optional leading + sign',
        )
      }

      const updateData: { on_call_number: string; on_call_name?: string } = {
        on_call_number: normalizedNumber,
      }

      if (onCallName !== undefined) {
        updateData.on_call_name = onCallName.trim()
      }

      const { data, error } = await supabase
        .from('departments')
        .update(updateData)
        .eq('id', departmentId)
        .select()
        .single()

      if (error) {
        Logger.error('Failed to update department on-call information', error)
        throw new Error(extractErrorMessage(error))
      }

      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['departments'] })
      invalidateReferenceQueries(queryClient)
      invalidateNotificationQueries(queryClient)
      void queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })
}
