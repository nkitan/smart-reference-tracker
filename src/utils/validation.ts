import type { CreateReferenceData, ReferenceStatus } from '@/types'

export const REFERENCE_STATUSES: readonly ReferenceStatus[] = [
  'SENT',
  'ACKNOWLEDGED',
  'SEEN',
  'COMPLETE',
]

export function isValidReferenceStatus(value: unknown): value is ReferenceStatus {
  return (
    typeof value === 'string' &&
    (REFERENCE_STATUSES as readonly string[]).includes(value)
  )
}

export interface ReferenceFormValues {
  patient_id: string
  patient_name: string
  provisional_diagnosis: string
  admitted_dept: string
  reason: string
  to_department_id: string
}

export type ReferenceFormErrors = Partial<Record<keyof ReferenceFormValues, string>>

export const MIN_REASON_LENGTH = 10
export const MIN_PATIENT_ID_LENGTH = 3

export function validateReferenceField(
  field: keyof ReferenceFormValues,
  value: string,
): string {
  const trimmed = typeof value === 'string' ? value.trim() : ''

  switch (field) {
    case 'patient_id':
      if (!trimmed) return 'Patient ID is required'
      if (trimmed.length < MIN_PATIENT_ID_LENGTH) {
        return `Patient ID must be at least ${MIN_PATIENT_ID_LENGTH} characters`
      }
      return ''
    case 'patient_name':
      return trimmed ? '' : 'Patient name is required'
    case 'provisional_diagnosis':
      return trimmed ? '' : 'Provisional diagnosis is required'
    case 'admitted_dept':
      return trimmed ? '' : 'Current department is required'
    case 'reason':
      if (!trimmed) return 'Reason for reference is required'
      if (trimmed.length < MIN_REASON_LENGTH) {
        return `Please provide a more detailed reason (at least ${MIN_REASON_LENGTH} characters)`
      }
      return ''
    case 'to_department_id':
      if (!trimmed) return 'Please select a department'
      if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
        return 'Please select a valid department'
      }
      return ''
    default:
      return ''
  }
}

export function validateReferenceForm(values: ReferenceFormValues): ReferenceFormErrors {
  const errors: ReferenceFormErrors = {}
  const fields: Array<keyof ReferenceFormValues> = [
    'patient_id',
    'patient_name',
    'provisional_diagnosis',
    'admitted_dept',
    'reason',
    'to_department_id',
  ]

  for (const field of fields) {
    const message = validateReferenceField(field, values[field])
    if (message) errors[field] = message
  }

  return errors
}

/**
 * Trims form values and converts the department ID after validation.
 */
export function toCreateReferencePayload(values: ReferenceFormValues): CreateReferenceData {
  const errors = validateReferenceForm(values)
  const firstError = Object.values(errors)[0]
  if (firstError) {
    throw new Error(firstError)
  }

  const departmentId = Number(values.to_department_id)
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    throw new Error('Please select a valid department')
  }

  return {
    patient_id: values.patient_id.trim(),
    patient_name: values.patient_name.trim(),
    provisional_diagnosis: values.provisional_diagnosis.trim(),
    admitted_dept: values.admitted_dept.trim(),
    reason: values.reason.trim(),
    to_department_id: departmentId,
  }
}
