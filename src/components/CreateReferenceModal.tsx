'use client'

import { useEffect, useState } from 'react'
import { useCreateReference, useDepartments, useProfile } from '@/hooks/useSupabase'
import { formatWhatsAppMessage, openWhatsApp } from '@/utils/whatsapp'
import { extractErrorMessage } from '@/utils/error-handling'
import {
  toCreateReferencePayload,
  validateReferenceField,
  validateReferenceForm,
  type ReferenceFormErrors,
  type ReferenceFormValues,
} from '@/utils/validation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { X, AlertCircle, Loader2, CheckCircle } from 'lucide-react'

interface CreateReferenceModalProps {
  onClose: () => void
  onSuccess: () => void
}

function getDepartmentName(data: unknown): string | undefined {
  if (!data) return undefined
  if (Array.isArray(data)) {
    return getDepartmentName(data[0])
  }
  if (typeof data === 'object' && 'name' in data) {
    const name = (data as { name?: unknown }).name
    return typeof name === 'string' && name.trim() ? name : undefined
  }
  return undefined
}

export function CreateReferenceModal({ onClose, onSuccess }: CreateReferenceModalProps) {
  const [formData, setFormData] = useState<ReferenceFormValues>({
    patient_id: '',
    patient_name: '',
    provisional_diagnosis: '',
    admitted_dept: '',
    reason: '',
    to_department_id: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<ReferenceFormErrors>({})
  const [success, setSuccess] = useState(false)
  const [whatsappNote, setWhatsappNote] = useState('')
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})

  const createMutation = useCreateReference()
  const { data: departments, isLoading: departmentsLoading } = useDepartments()
  const { data: profile } = useProfile()

  // Auto-fill admitted department from the user's profile when available.
  useEffect(() => {
    const deptName = getDepartmentName(profile?.departments)
    if (deptName && !formData.admitted_dept) {
      setFormData((prev) =>
        prev.admitted_dept ? prev : { ...prev, admitted_dept: deptName },
      )
    }
  }, [profile, formData.admitted_dept])

  // Close on Escape unless a submission is in flight.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        if (success) {
          onSuccess()
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSubmitting, onClose, onSuccess, success])

  const validateForm = () => {
    const newErrors = validateReferenceForm(formData)
    const allTouched: Record<string, boolean> = {}
    Object.keys(formData).forEach((field) => {
      allTouched[field] = true
    })
    setTouchedFields((prev) => ({ ...prev, ...allTouched }))
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)
    setError('')
    setSuccess(false)
    setWhatsappNote('')

    try {
      const payload = toCreateReferencePayload(formData)
      const result = await createMutation.mutateAsync(payload)

      setSuccess(true)

      const receivingDepartment = Array.isArray(result.departments)
        ? result.departments[0]
        : result.departments

      if (!receivingDepartment?.on_call_number) {
        setWhatsappNote(
          'No on-call number is configured for the receiving department, so WhatsApp was not opened.',
        )
      } else if (profile) {
        const message = formatWhatsAppMessage(
          payload.patient_name,
          payload.patient_id,
          payload.provisional_diagnosis,
          payload.admitted_dept,
          payload.reason,
          profile.name,
          getDepartmentName(profile.departments) || 'Unknown Department',
        )
        const whatsappResult = openWhatsApp(receivingDepartment.on_call_number, message)
        if (!whatsappResult.ok) {
          setWhatsappNote(
            whatsappResult.error ||
              'Unable to open WhatsApp automatically. You can contact the department directly.',
          )
          console.error('Failed to open WhatsApp:', whatsappResult.error)
        } else {
          setWhatsappNote('WhatsApp opened in a new tab with the reference details.')
        }
      } else {
        setWhatsappNote(
          'Your profile could not be loaded, so WhatsApp was not opened automatically.',
        )
      }
    } catch (err: unknown) {
      const message = extractErrorMessage(err)
      setError(message || 'Failed to create reference')
      console.error('Reference creation failed:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (field: keyof ReferenceFormValues, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setTouchedFields((prev) => ({ ...prev, [field]: true }))

    if (touchedFields[field]) {
      const errorMessage = validateReferenceField(field, value)
      setErrors((prev) => ({ ...prev, [field]: errorMessage }))
    }
  }

  const handleBlur = (field: keyof ReferenceFormValues) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }))
    const errorMessage = validateReferenceField(field, formData[field])
    setErrors((prev) => ({ ...prev, [field]: errorMessage }))
  }

  if (departmentsLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div
          className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6 text-center"
          role="dialog"
          aria-modal="true"
          aria-busy="true"
          aria-label="Loading departments"
        >
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <div className="text-lg text-gray-900 dark:text-white">Loading departments...</div>
        </div>
      </div>
    )
  }

  if (!departments || departments.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div
          className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="no-departments-title"
        >
          <div
            id="no-departments-title"
            className="text-xl font-semibold text-gray-900 dark:text-white mb-4"
          >
            No Departments Available
          </div>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            No departments are available to send references to. Please contact the administrator.
          </p>
          <Button onClick={onClose} className="w-full">
            Close
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={() => {
        if (!isSubmitting && !success) onClose()
      }}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto relative"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-reference-title"
        onClick={(event) => event.stopPropagation()}
      >
        {success && (
          <div className="absolute inset-0 bg-white dark:bg-gray-800 flex items-center justify-center z-10 rounded-lg">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full mx-auto flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Reference Created!
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-3">
                Your reference has been successfully created.
              </p>
              {whatsappNote && (
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-6" role="status">
                  {whatsappNote}
                </p>
              )}
              <Button onClick={onSuccess} className="w-full">
                Close
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2
            id="create-reference-title"
            className="text-xl font-semibold text-gray-900 dark:text-white"
          >
            Create New Reference
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="patient_id"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Patient ID <span className="text-red-500">*</span>
            </label>
            <Input
              id="patient_id"
              type="text"
              required
              autoFocus
              value={formData.patient_id}
              onChange={(e) => handleInputChange('patient_id', e.target.value)}
              onBlur={() => handleBlur('patient_id')}
              placeholder="Enter patient ID"
              className={errors.patient_id ? 'border-red-500' : ''}
              aria-invalid={!!errors.patient_id}
              aria-describedby={errors.patient_id ? 'patient_id-error' : undefined}
            />
            {errors.patient_id && (
              <p id="patient_id-error" className="mt-1 text-sm text-red-600">
                {errors.patient_id}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="patient_name"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Patient Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="patient_name"
              type="text"
              required
              value={formData.patient_name}
              onChange={(e) => handleInputChange('patient_name', e.target.value)}
              onBlur={() => handleBlur('patient_name')}
              placeholder="Enter patient name"
              className={errors.patient_name ? 'border-red-500' : ''}
              aria-invalid={!!errors.patient_name}
              aria-describedby={errors.patient_name ? 'patient_name-error' : undefined}
            />
            {errors.patient_name && (
              <p id="patient_name-error" className="mt-1 text-sm text-red-600">
                {errors.patient_name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="provisional_diagnosis"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Provisional Diagnosis <span className="text-red-500">*</span>
            </label>
            <Input
              id="provisional_diagnosis"
              type="text"
              required
              value={formData.provisional_diagnosis}
              onChange={(e) => handleInputChange('provisional_diagnosis', e.target.value)}
              onBlur={() => handleBlur('provisional_diagnosis')}
              placeholder="Enter provisional diagnosis"
              className={errors.provisional_diagnosis ? 'border-red-500' : ''}
              aria-invalid={!!errors.provisional_diagnosis}
              aria-describedby={
                errors.provisional_diagnosis ? 'provisional_diagnosis-error' : undefined
              }
            />
            {errors.provisional_diagnosis && (
              <p id="provisional_diagnosis-error" className="mt-1 text-sm text-red-600">
                {errors.provisional_diagnosis}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admitted_dept"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Currently Admitted Department <span className="text-red-500">*</span>
            </label>
            <Input
              id="admitted_dept"
              type="text"
              required
              value={formData.admitted_dept}
              onChange={(e) => handleInputChange('admitted_dept', e.target.value)}
              onBlur={() => handleBlur('admitted_dept')}
              placeholder="Enter current department"
              className={errors.admitted_dept ? 'border-red-500' : ''}
              aria-invalid={!!errors.admitted_dept}
              aria-describedby={errors.admitted_dept ? 'admitted_dept-error' : undefined}
            />
            {errors.admitted_dept && (
              <p id="admitted_dept-error" className="mt-1 text-sm text-red-600">
                {errors.admitted_dept}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="to_department_id"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Refer to Department <span className="text-red-500">*</span>
            </label>
            <select
              id="to_department_id"
              required
              value={formData.to_department_id}
              onChange={(e) => handleInputChange('to_department_id', e.target.value)}
              onBlur={() => handleBlur('to_department_id')}
              className={`block w-full rounded-md border ${
                errors.to_department_id ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              } bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-blue-500`}
              aria-invalid={!!errors.to_department_id}
              aria-describedby={errors.to_department_id ? 'to_department_id-error' : undefined}
            >
              <option value="">Select department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            {errors.to_department_id && (
              <p id="to_department_id-error" className="mt-1 text-sm text-red-600">
                {errors.to_department_id}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reason"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Reason for Reference <span className="text-red-500">*</span>
            </label>
            <textarea
              id="reason"
              required
              value={formData.reason}
              onChange={(e) => handleInputChange('reason', e.target.value)}
              onBlur={() => handleBlur('reason')}
              rows={3}
              className={`block w-full rounded-md border ${
                errors.reason ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              } bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-blue-500`}
              placeholder="Explain the reason for this reference"
              aria-invalid={!!errors.reason}
              aria-describedby={errors.reason ? 'reason-error' : undefined}
            />
            {errors.reason && (
              <p id="reason-error" className="mt-1 text-sm text-red-600">
                {errors.reason}
              </p>
            )}
          </div>

          {error && (
            <div
              className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-start"
              role="alert"
            >
              <AlertCircle className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Reference</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
