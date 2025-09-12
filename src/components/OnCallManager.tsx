'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useDepartments, useUpdateDepartmentOnCall, useProfile } from '@/hooks/useSupabase'
import { Phone, Save, X, LockIcon } from 'lucide-react'

export function OnCallManager({ onClose }: { onClose: () => void }) {
  const { data: departments, isLoading: departmentsLoading } = useDepartments()
  const { data: userProfile, isLoading: profileLoading } = useProfile()
  const [editableDepartments, setEditableDepartments] = useState<Map<number, { name: string, number: string }>>(new Map())
  const updateOnCallMutation = useUpdateDepartmentOnCall()
  const [saveStatus, setSaveStatus] = useState<Map<number, 'idle' | 'saving' | 'success' | 'error'>>(new Map())

  const handleEditOnCall = (departmentId: number, currentName: string, currentNumber: string) => {
    const newEditableDepts = new Map(editableDepartments)
    newEditableDepts.set(departmentId, { name: currentName, number: currentNumber })
    setEditableDepartments(newEditableDepts)
  }

  const handleChange = (departmentId: number, field: 'name' | 'number', value: string) => {
    const newEditableDepts = new Map(editableDepartments)
    const currentValues = newEditableDepts.get(departmentId) || { name: '', number: '' }
    newEditableDepts.set(departmentId, { ...currentValues, [field]: value })
    setEditableDepartments(newEditableDepts)
  }

  const handleSave = async (departmentId: number) => {
    const editableData = editableDepartments.get(departmentId)
    if (!editableData) return
    
    const newStatus = new Map(saveStatus)
    newStatus.set(departmentId, 'saving')
    setSaveStatus(newStatus)
    
    try {
      await updateOnCallMutation.mutateAsync({ 
        departmentId, 
        onCallNumber: editableData.number, 
        onCallName: editableData.name 
      })
      
      newStatus.set(departmentId, 'success')
      setSaveStatus(newStatus)
      
      // Clear edit state after a successful save
      setTimeout(() => {
        const updatedStatus = new Map(saveStatus)
        updatedStatus.set(departmentId, 'idle')
        setSaveStatus(updatedStatus)
        
        const newEditableDepts = new Map(editableDepartments)
        newEditableDepts.delete(departmentId)
        setEditableDepartments(newEditableDepts)
      }, 2000)
  } catch {
      newStatus.set(departmentId, 'error')
      setSaveStatus(newStatus)
      
      // Clear error state after a delay
      setTimeout(() => {
        const updatedStatus = new Map(saveStatus)
        updatedStatus.set(departmentId, 'idle')
        setSaveStatus(updatedStatus)
      }, 3000)
    }
  }

  const cancelEdit = (departmentId: number) => {
    const newEditableDepts = new Map(editableDepartments)
    newEditableDepts.delete(departmentId)
    setEditableDepartments(newEditableDepts)
  }

  const getStatusColor = (status?: 'idle' | 'saving' | 'success' | 'error') => {
    switch (status) {
      case 'saving': return 'text-blue-500'
      case 'success': return 'text-green-500'
      case 'error': return 'text-red-500'
      default: return ''
    }
  }

  const getStatusText = (status?: 'idle' | 'saving' | 'success' | 'error') => {
    switch (status) {
      case 'saving': return 'Saving...'
      case 'success': return 'Saved!'
      case 'error': return 'Error!'
      default: return ''
    }
  }

  // Check if user can edit a department (only if it's their own department)
  const canEditDepartment = (departmentId: number) => {
    return userProfile?.department_id === departmentId
  }

  const isLoading = departmentsLoading || profileLoading

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="animate-pulse flex flex-col items-center justify-center p-10">
            <div className="rounded-full bg-gray-200 dark:bg-gray-700 h-12 w-12 mb-4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            <Phone className="inline-block mr-2 h-5 w-5" />
            Update On-Call Information
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </Button>
        </div>
        
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          View on-call information for all departments. You can only update the on-call doctor&apos;s name and phone number for your own department.
        </p>
        
        <div className="border dark:border-gray-700 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  On-Call Doctor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  On-Call Number
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {departments?.map((dept) => (
                <tr key={dept.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${canEditDepartment(dept.id) ? 'bg-blue-50 dark:bg-blue-900/10' : ''}`}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {dept.name}
                    {dept.id === userProfile?.department_id && (
                      <span className="ml-2 text-xs text-blue-600 dark:text-blue-400">(Your Department)</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                    {editableDepartments.has(dept.id) ? (
                      <div className="flex items-center">
                        <Input 
                          type="text"
                          value={editableDepartments.get(dept.id)?.name || ''}
                          onChange={(e) => handleChange(dept.id, 'name', e.target.value)}
                          className="w-full"
                          placeholder="Enter on-call doctor&apos;s name"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center">
                        {dept.on_call_name || 'Not set'}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                    {editableDepartments.has(dept.id) ? (
                      <div className="flex items-center">
                        <Input 
                          type="tel"
                          value={editableDepartments.get(dept.id)?.number || ''}
                          onChange={(e) => handleChange(dept.id, 'number', e.target.value)}
                          className="w-full"
                          placeholder="Enter phone number (e.g., +1234567890)"
                          pattern="^\+?[0-9]{10,15}$"
                          title="Phone number should be 10-15 digits with optional + prefix"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-2 text-gray-400" />
                        {dept.on_call_number || 'Not set'}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editableDepartments.has(dept.id) ? (
                      <div className="flex items-center justify-end space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => cancelEdit(dept.id)}
                          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleSave(dept.id)}
                          className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          <Save className="h-4 w-4" />
                        </Button>
                        <span className={`text-xs ${getStatusColor(saveStatus.get(dept.id))}`}>
                          {getStatusText(saveStatus.get(dept.id))}
                        </span>
                      </div>
                    ) : canEditDepartment(dept.id) ? (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleEditOnCall(dept.id, dept.on_call_name || '', dept.on_call_number || '')}
                        className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Edit
                      </Button>
                    ) : (
                      <div className="flex items-center justify-end text-gray-400">
                        <LockIcon className="h-4 w-4 mr-1" />
                        <span className="text-xs">View Only</span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="mt-6 flex justify-end">
          <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white">
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
