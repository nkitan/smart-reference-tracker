export interface Department {
  id: number
  name: string
  on_call_number: string
  on_call_name?: string
}

export interface Profile {
  id: string
  name: string
  department_id: number
  phone_number?: string
  departments?: Department
}

export type ReferenceStatus = 'SENT' | 'ACKNOWLEDGED' | 'SEEN' | 'COMPLETE'

export interface Reference {
  id: number
  patient_id: string
  patient_name: string
  provisional_diagnosis: string
  admitted_dept: string
  reason: string
  status: ReferenceStatus
  created_at: string
  from_user_id: string
  to_department_id: number
  departments?: Department
  profiles?: {
    id: string
    name: string
    departments: Department
  }
  from_user?: {
    id: string
    name: string
    departments: Department
  }
}

export interface CreateReferenceData {
  patient_id: string
  patient_name: string
  provisional_diagnosis: string
  admitted_dept: string
  reason: string
  to_department_id: number
}

export interface Notification {
  id: number
  patient_id: string
  patient_name: string
  status: ReferenceStatus
  created_at: string
  profiles?: {
    id: string
    name: string
  }
  from_user?: {
    id: string
    name: string
  }
}

export interface FormError {
  [key: string]: string
}

export interface SearchFilters {
  term: string
  status?: ReferenceStatus | 'ALL'
}

export type TabType = 'sent' | 'received'
