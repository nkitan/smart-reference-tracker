'use client'

import { useState, useEffect } from 'react'
import { useProfile, useDepartments, useUpdateDepartmentOnCall } from '@/hooks/useSupabase'
import { Phone, X, Save, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface UpdateMyDepartmentOnCallProps {
  onClose: () => void
}

export function UpdateMyDepartmentOnCall({ onClose }: UpdateMyDepartmentOnCallProps) {
  const { data: profile, isLoading: profileLoading } = useProfile()
  const { data: departments, isLoading: departmentsLoading } = useDepartments()
  const updateOnCallMutation = useUpdateDepartmentOnCall()
  
  const [onCallName, setOnCallName] = useState('')
  const [onCallNumber, setOnCallNumber] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Get user's department
  const userDepartment = departments?.find(dept => dept.id === profile?.department_id)

  // Load current values when component mounts
  useEffect(() => {
    if (userDepartment) {
      setOnCallName(userDepartment.on_call_name || '')
      setOnCallNumber(userDepartment.on_call_number || '')
    }
  }, [userDepartment])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!profile?.department_id) {
      setError('No department found for your profile')
      return
    }

    if (!onCallNumber.trim()) {
      setError('On-call number is required')
      return
    }

    setError('')
    
    try {
      await updateOnCallMutation.mutateAsync({
        departmentId: profile.department_id,
        onCallNumber: onCallNumber.trim(),
        onCallName: onCallName.trim()
      })
      
      setSuccess(true)
      setTimeout(() => {
        onClose()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update on-call information')
    }
  }

  if (profileLoading || departmentsLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
          <div className="animate-pulse flex flex-col items-center justify-center p-10">
            <div className="rounded-full bg-gray-200 dark:bg-gray-700 h-12 w-12 mb-4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!userDepartment) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Update On-Call Information
            </h2>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
              <X className="h-5 w-5" />
            </Button>
          </div>
          
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <p className="text-red-700 dark:text-red-300">
                No department found for your profile. Please contact an administrator.
              </p>
            </div>
          </div>
          
          <div className="mt-6 flex justify-end">
            <Button onClick={onClose} variant="outline">
              Close
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            <Phone className="inline-block mr-2 h-5 w-5" />
            Update On-Call Information
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-sm text-blue-700 dark:text-blue-300">
            <strong>Department:</strong> {userDepartment.name}
          </p>
        </div>

        {success && (
          <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-green-700 dark:text-green-300">
                  On-call information updated successfully!
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="onCallName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              On-Call Doctor Name
            </label>
            <Input
              id="onCallName"
              type="text"
              value={onCallName}
              onChange={(e) => setOnCallName(e.target.value)}
              placeholder="Enter doctor's name"
              className="w-full"
            />
          </div>

          <div>
            <label htmlFor="onCallNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              On-Call Number <span className="text-red-500">*</span>
            </label>
            <Input
              id="onCallNumber"
              type="tel"
              value={onCallNumber}
              onChange={(e) => setOnCallNumber(e.target.value)}
              placeholder="Enter phone number (e.g., +1234567890)"
              pattern="^\+?[0-9]{10,15}$"
              title="Phone number should be 10-15 digits with optional + prefix"
              className="w-full"
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateOnCallMutation.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {updateOnCallMutation.isPending ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Updating...
                </div>
              ) : (
                <div className="flex items-center">
                  <Save className="h-4 w-4 mr-2" />
                  Update
                </div>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
