import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase URL or Anon Key. Make sure to set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
})

export type Database = {
  public: {
    Tables: {
      departments: {
        Row: {
          id: number
          name: string
          on_call_number: string
        }
        Insert: {
          id?: number
          name: string
          on_call_number: string
        }
        Update: {
          id?: number
          name?: string
          on_call_number?: string
        }
      }
      profiles: {
        Row: {
          id: string
          name: string
          department_id: number
        }
        Insert: {
          id: string
          name: string
          department_id: number
        }
        Update: {
          id?: string
          name?: string
          department_id?: number
        }
      }
      patient_references: {
        Row: {
          id: number
          patient_id: string
          patient_name: string
          provisional_diagnosis: string
          admitted_dept: string
          reason: string
          status: string
          created_at: string
          from_user_id: string
          to_department_id: number
        }
        Insert: {
          id?: number
          patient_id: string
          patient_name: string
          provisional_diagnosis: string
          admitted_dept: string
          reason: string
          status?: string
          created_at?: string
          from_user_id?: string
          to_department_id: number
        }
        Update: {
          id?: number
          patient_id?: string
          patient_name?: string
          provisional_diagnosis?: string
          admitted_dept?: string
          reason?: string
          status?: string
          created_at?: string
          from_user_id?: string
          to_department_id?: number
        }
      }
    }
  }
}
