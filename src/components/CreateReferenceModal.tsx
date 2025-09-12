'use client'

import { useState, useEffect } from 'react'
import { useCreateReference, useDepartments, useProfile } from '@/hooks/useSupabase'
import { formatWhatsAppMessage, openWhatsApp } from '@/utils/whatsapp'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { X, AlertCircle, Loader2, CheckCircle } from 'lucide-react'

interface CreateReferenceModalProps {
  onClose: () => void
  onSuccess: () => void
}

export function CreateReferenceModal({ onClose, onSuccess }: CreateReferenceModalProps) {
  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    provisional_diagnosis: '',
    admitted_dept: '',
    reason: '',
    to_department_id: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState(false)
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})

  const createMutation = useCreateReference()
  const { data: departments, isLoading: departmentsLoading } = useDepartments()
  const { data: profile } = useProfile()

  // Auto-fill admitted department if profile is available
  useEffect(() => {
    const deptData = profile?.departments as { name?: string } | { name?: string }[] | undefined
    const deptName = Array.isArray(deptData) ? deptData[0]?.name : deptData?.name
    if (deptName && !formData.admitted_dept) {
      setFormData(prev => ({
        ...prev,
        admitted_dept: deptName
      }))
    }
  }, [profile, formData.admitted_dept])

  const validateField = (field: string, value: string) => {
    let errorMessage = ''
    
    switch (field) {
      case 'patient_id':
        if (!value.trim()) {
          errorMessage = 'Patient ID is required'
        } else if (value.length < 3) {
          errorMessage = 'Patient ID must be at least 3 characters'
        }
        break
      case 'patient_name':
        if (!value.trim()) {
          errorMessage = 'Patient name is required'
        }
        break
      case 'provisional_diagnosis':
        if (!value.trim()) {
          errorMessage = 'Provisional diagnosis is required'
        }
        break
      case 'admitted_dept':
        if (!value.trim()) {
          errorMessage = 'Current department is required'
        }
        break
      case 'reason':
        if (!value.trim()) {
          errorMessage = 'Reason for reference is required'
        } else if (value.trim().length < 10) {
          errorMessage = 'Please provide a more detailed reason (at least 10 characters)'
        }
        break
      case 'to_department_id':
        if (!value) {
          errorMessage = 'Please select a department'
        }
        break
      default:
        break
    }
    
    return errorMessage
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    let isValid = true
    
    // Mark all fields as touched during form submission
    const allTouched: Record<string, boolean> = {}
    
    // Validate each field
    Object.entries(formData).forEach(([field, value]) => {
      allTouched[field] = true
      const errorMessage = validateField(field, value.toString())
      if (errorMessage) {
        newErrors[field] = errorMessage
        isValid = false
      }
    })
    
    setTouchedFields(allTouched)
    setErrors(newErrors)
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    setIsSubmitting(true)
    setError('')
    setSuccess(false)

    try {
      const result = await createMutation.mutateAsync({
        ...formData,
        to_department_id: parseInt(formData.to_department_id),
      })

      setSuccess(true)

      // Generate WhatsApp message
    if (result.departments && profile) {
        const message = formatWhatsAppMessage(
          formData.patient_name,
          formData.patient_id,
          formData.provisional_diagnosis,
          formData.admitted_dept,
          formData.reason,
          profile.name,
          (() => {
            const deptData = profile.departments as { name?: string } | { name?: string }[] | undefined
            return Array.isArray(deptData) ? (deptData[0]?.name || 'Unknown Department') : (deptData?.name || 'Unknown Department')
          })()
        )

        // Open WhatsApp
        setTimeout(() => {
          const dept = Array.isArray(result.departments) ? result.departments[0] : result.departments
          if (dept?.on_call_number) {
            const success = openWhatsApp(dept.on_call_number, message)
            if (!success) {
              console.error('Failed to open WhatsApp with number:', dept.on_call_number)
            }
          } else {
            console.warn('No on-call number available for department:', dept)
          }
        }, 500)
      }

      // Slight delay before closing the modal
      setTimeout(() => {
        onSuccess()
      }, 1500)
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err ? (err as { message?: string }).message || 'Failed to create reference' : 'Failed to create reference'
      setError(message)
      console.error('Reference creation failed:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [field]: true }))
    
    // Validate the field if it's been touched
    if (touchedFields[field]) {
      const errorMessage = validateField(field, value)
      setErrors(prev => ({ ...prev, [field]: errorMessage }))
    }
  }

  const handleBlur = (field: string) => {
    setTouchedFields(prev => ({ ...prev, [field]: true }))
    const errorMessage = validateField(field, formData[field as keyof typeof formData].toString())
    setErrors(prev => ({ ...prev, [field]: errorMessage }))
  }

  // Check if departments is loading or unavailable
  if (departmentsLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-md w-full p-6 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <div className="text-lg">Loading departments...</div>
        </div>
      </div>
    )
  }

  if (!departments || departments.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-md w-full p-6">
          <div className="text-xl font-semibold text-gray-900 mb-4">No Departments Available</div>
          <p className="text-gray-600 mb-6">
            No departments are available to send references to. Please contact the administrator.
          </p>
          <Button onClick={onClose} className="w-full">Close</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto relative">
        {success && (
          <div className="absolute inset-0 bg-white bg-opacity-95 flex items-center justify-center z-10 rounded-lg">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 rounded-full mx-auto flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Reference Created!</h3>
              <p className="text-gray-600 mb-6">Your reference has been successfully created and a WhatsApp message is being prepared.</p>
              <Button
                onClick={onSuccess}
                className="w-full"
              >
                Close
              </Button>
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Create New Reference</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patient ID <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              required
              value={formData.patient_id}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                handleInputChange('patient_id', e.target.value)
              }
              onBlur={() => handleBlur('patient_id')}
              placeholder="Enter patient ID"
              className={errors.patient_id ? "border-red-500" : ""}
              aria-invalid={!!errors.patient_id}
              aria-describedby={errors.patient_id ? "patient_id-error" : ""}
            />
            {errors.patient_id && (
              <p id="patient_id-error" className="mt-1 text-sm text-red-600">{errors.patient_id}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patient Name <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              required
              value={formData.patient_name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                handleInputChange('patient_name', e.target.value)
              }
              onBlur={() => handleBlur('patient_name')}
              placeholder="Enter patient name"
              className={errors.patient_name ? "border-red-500" : ""}
              aria-invalid={!!errors.patient_name}
              aria-describedby={errors.patient_name ? "patient_name-error" : ""}
            />
            {errors.patient_name && (
              <p id="patient_name-error" className="mt-1 text-sm text-red-600">{errors.patient_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Provisional Diagnosis <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              required
              value={formData.provisional_diagnosis}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                handleInputChange('provisional_diagnosis', e.target.value)
              }
              onBlur={() => handleBlur('provisional_diagnosis')}
              placeholder="Enter provisional diagnosis"
              className={errors.provisional_diagnosis ? "border-red-500" : ""}
              aria-invalid={!!errors.provisional_diagnosis}
              aria-describedby={errors.provisional_diagnosis ? "provisional_diagnosis-error" : ""}
            />
            {errors.provisional_diagnosis && (
              <p id="provisional_diagnosis-error" className="mt-1 text-sm text-red-600">{errors.provisional_diagnosis}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Currently Admitted Department <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              required
              value={formData.admitted_dept}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                handleInputChange('admitted_dept', e.target.value)
              }
              onBlur={() => handleBlur('admitted_dept')}
              placeholder="Enter current department"
              className={errors.admitted_dept ? "border-red-500" : ""}
              aria-invalid={!!errors.admitted_dept}
              aria-describedby={errors.admitted_dept ? "admitted_dept-error" : ""}
            />
            {errors.admitted_dept && (
              <p id="admitted_dept-error" className="mt-1 text-sm text-red-600">{errors.admitted_dept}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Refer to Department <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.to_department_id}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => 
                handleInputChange('to_department_id', e.target.value)
              }
              onBlur={() => handleBlur('to_department_id')}
              className={`block w-full rounded-md border ${errors.to_department_id ? "border-red-500" : "border-gray-300 dark:border-gray-600"} bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-blue-500`}
              aria-invalid={!!errors.to_department_id}
              aria-describedby={errors.to_department_id ? "to_department_id-error" : ""}
            >
              <option value="">Select department</option>
              {departments?.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            {errors.to_department_id && (
              <p id="to_department_id-error" className="mt-1 text-sm text-red-600">{errors.to_department_id}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for Reference <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              value={formData.reason}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => 
                handleInputChange('reason', e.target.value)
              }
              onBlur={() => handleBlur('reason')}
              rows={3}
              className={`block w-full rounded-md border ${errors.reason ? "border-red-500" : "border-gray-300 dark:border-gray-600"} bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-blue-500`}
              placeholder="Explain the reason for this reference"
              aria-invalid={!!errors.reason}
              aria-describedby={errors.reason ? "reason-error" : ""}
            />
            {errors.reason && (
              <p id="reason-error" className="mt-1 text-sm text-red-600">{errors.reason}</p>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-start">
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
