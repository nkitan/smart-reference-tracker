'use client'

import { useState } from 'react'
import { useUpdateReferenceStatus } from '@/hooks/useSupabase'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { formatDistanceToNow } from 'date-fns'
import { Clock, Check, AlertCircle, EyeIcon, Phone, X, User, Building } from 'lucide-react'

type DepartmentRecord = {
  id: number
  name: string
  on_call_number: string
  on_call_name?: string
}

interface Reference {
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
  departments?: DepartmentRecord | DepartmentRecord[]
  from_user?: {
    id: string
    name: string
    phone_number?: string
    departments: {
      id: number
      name: string
      on_call_number?: string
      on_call_name?: string
    }
  }
  profiles?: {
    id: string
    name: string
    phone_number?: string
    department_id: number
    departments: {
      id: number
      name: string
      on_call_number?: string
      on_call_name?: string
    }
  }
}

interface ReferencesTableProps {
  references: Reference[]
  loading: boolean
  type: 'sent' | 'received'
}

interface ContactModalData {
  show: boolean
  title: string
  contacts: Array<{
    label: string
    name: string
    phone: string
    department?: string
  }>
}

export function ReferencesTable({ references, loading, type }: ReferencesTableProps) {
  const updateStatusMutation = useUpdateReferenceStatus()
  const [contactModal, setContactModal] = useState<ContactModalData>({
    show: false,
    title: '',
    contacts: []
  })

  // Utility function to safely extract a valid on-call number from departments data
  const getValidOnCallNumber = (departmentData: Reference['departments']): boolean => {
    if (Array.isArray(departmentData)) {
      return departmentData.length > 0 && !!departmentData[0]?.on_call_number && departmentData[0].on_call_number.trim() !== ''
    }
    if (departmentData) {
      return !!departmentData.on_call_number && departmentData.on_call_number.trim() !== ''
    }
    return false
  }

  const getDepartmentName = (departmentData: Reference['departments']): string => {
    if (Array.isArray(departmentData)) {
      return departmentData[0]?.name || ''
    }
    return departmentData?.name || ''
  }

  const getOnCallNumber = (departmentData: Reference['departments']): string => {
    if (Array.isArray(departmentData)) {
      return departmentData[0]?.on_call_number || ''
    }
    return departmentData?.on_call_number || ''
  }

  const getOnCallName = (departmentData: Reference['departments']): string => {
    if (Array.isArray(departmentData)) {
      return departmentData[0]?.on_call_name || ''
    }
    return departmentData?.on_call_name || ''
  }

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status })
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'SENT':
        return 'default'
      case 'ACKNOWLEDGED':
        return 'secondary'
      case 'SEEN':
        return 'success'
      case 'COMPLETE':
        return 'success'
      default:
        return 'default'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SENT':
        return <Clock className="h-4 w-4 mr-1" />
      case 'ACKNOWLEDGED':
        return <Check className="h-4 w-4 mr-1" />
      case 'SEEN':
        return <EyeIcon className="h-4 w-4 mr-1" />
      case 'COMPLETE':
        return <Check className="h-4 w-4 mr-1" />
      default:
        return <AlertCircle className="h-4 w-4 mr-1" />
    }
  }

  const handleContactClick = (reference: Reference) => {
    if (type === 'sent') {
      // For sent references, show the on-call doctor's name and number of the receiving department
      const departmentData = reference.departments;
      const departmentName = getDepartmentName(departmentData);
      const onCallNumber = getOnCallNumber(departmentData);
      const onCallName = getOnCallName(departmentData);
      
      if (onCallNumber && onCallNumber.trim() !== '') {
        setContactModal({
          show: true,
          title: `Contact ${departmentName} Department`,
          contacts: [{
            label: 'Department On-Call Doctor',
            name: onCallName || 'Not specified',
            phone: onCallNumber,
            department: departmentName
          }]
        });
      } else {
        setContactModal({
          show: true,
          title: `${departmentName} Department`,
          contacts: [{
            label: 'Department Contact',
            name: 'No on-call doctor assigned',
            phone: 'Not available',
            department: departmentName
          }]
        });
      }
    } else {
      // For received references, show both sender's details and sender's department on-call info
      const senderInfo = reference.from_user || reference.profiles;
      
      if (senderInfo) {
        const senderName = senderInfo.name || '';
        const phoneNumber = senderInfo.phone_number || '';
        const senderDeptData = senderInfo.departments;
        const senderDeptName = senderDeptData?.name || '';
        const senderDeptOnCallNumber = senderDeptData?.on_call_number || '';
        const senderDeptOnCallName = senderDeptData?.on_call_name || '';
        
        const contacts = [];
        
        // Add sender contact
        contacts.push({
          label: 'Reference Sender',
          name: `Dr. ${senderName}`,
          phone: phoneNumber || 'Not available',
          department: senderDeptName
        });
        
        // Add department on-call contact if different from sender
        if (senderDeptOnCallNumber && senderDeptOnCallNumber.trim() !== '') {
          contacts.push({
            label: 'Department On-Call Doctor',
            name: senderDeptOnCallName || 'Not specified',
            phone: senderDeptOnCallNumber,
            department: senderDeptName
          });
        }
        
        setContactModal({
          show: true,
          title: `Contact Information`,
          contacts
        });
      } else {
        setContactModal({
          show: true,
          title: 'Contact Information',
          contacts: [{
            label: 'Sender Information',
            name: 'Not available',
            phone: 'Not available'
          }]
        });
      }
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-pulse flex flex-col items-center justify-center">
          <div className="rounded-full bg-gray-200 dark:bg-gray-700 h-12 w-12 mb-4"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
        </div>
      </div>
    )
  }

  if (references.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-8">
          <div className="text-gray-500 dark:text-gray-400 mb-2">
            {type === 'sent' 
              ? 'You haven\'t sent any references yet.' 
              : 'No references received for your department yet.'
            }
          </div>
          {type === 'sent' && (
            <p className="text-sm text-gray-400 dark:text-gray-500">
              Use the &quot;Create New Reference&quot; button to send a patient reference.
            </p>
          )}
        </div>
      </div>
    )
  }
  
  return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Patient
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Diagnosis
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {type === 'sent' ? 'To Department' : 'From'}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Created
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
          {references.map((reference) => (
            <tr key={reference.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
              <td className="px-6 py-4">
                <div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {reference.patient_name}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    ID: {reference.patient_id}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {reference.admitted_dept}
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="text-sm text-gray-900 dark:text-gray-100">
                  {reference.provisional_diagnosis}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                  {reference.reason}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm text-gray-900 dark:text-gray-100">
                  {type === 'sent' 
                    ? getDepartmentName(reference.departments)
                    : `Dr. ${reference.from_user?.name || reference.profiles?.name}`
                  }
                </div>
                {type === 'received' && (
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {reference.from_user?.departments?.name || reference.profiles?.departments?.name}
                  </div>
                )}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <Badge variant={getStatusBadgeVariant(reference.status)}>
                  {getStatusIcon(reference.status)}
                  {reference.status}
                </Badge>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                {formatDistanceToNow(new Date(reference.created_at), { addSuffix: true })}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                {type === 'received' && reference.status === 'SENT' && (
                  <Button
                    onClick={() => handleStatusUpdate(reference.id, 'ACKNOWLEDGED')}
                    disabled={updateStatusMutation.isPending}
                    variant="outline"
                    size="sm"
                    className="mr-2"
                  >
                    Acknowledge
                  </Button>
                )}
                {type === 'received' && reference.status === 'ACKNOWLEDGED' && (
                  <Button
                    onClick={() => handleStatusUpdate(reference.id, 'SEEN')}
                    disabled={updateStatusMutation.isPending}
                    variant="outline"
                    size="sm"
                    className="mr-2"
                  >
                    Mark as Seen
                  </Button>
                )}
                {type === 'sent' && (reference.status === 'ACKNOWLEDGED' || reference.status === 'SEEN') && (
                  <Button
                    onClick={() => handleStatusUpdate(reference.id, 'COMPLETE')}
                    disabled={updateStatusMutation.isPending}
                    variant="outline"
                    size="sm"
                  >
                    Mark as Complete
                  </Button>
                )}
                <Button
                  onClick={() => handleContactClick(reference)}
                  disabled={type === 'sent' 
                    ? !getValidOnCallNumber(reference.departments)
                    : false} // Always enable for received references since we show both sender and dept info
                  variant="ghost"
                  size="sm"
                  className="ml-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 flex items-center cursor-pointer"
                  title={type === 'sent' ? 'Show the on-call contact information for this department' : 'Show sender and department contact information'}
                >
                  <Phone className="h-4 w-4 mr-1.5" />
                  {type === 'sent' ? 'Contact Dept' : 'Contact Sender & Dept'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Beautiful Contact Modal */}
      {contactModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {contactModal.title}
              </h3>
              <button
                onClick={() => setContactModal({ show: false, title: '', contacts: [] })}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {contactModal.contacts.map((contact, index) => (
                <div key={index} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      {contact.label.includes('Department') ? (
                        <Building className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                      ) : (
                        <User className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {contact.label}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                        <strong>Name:</strong> {contact.name}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300 mt-1 flex items-center">
                        <Phone className="h-4 w-4 mr-1.5 text-gray-400" />
                        <span className={contact.phone === 'Not available' ? 'text-gray-400' : 'text-blue-600 dark:text-blue-400'}>
                          {contact.phone}
                        </span>
                      </div>
                      {contact.department && (
                        <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                          <strong>Department:</strong> {contact.department}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end p-6 border-t border-gray-200 dark:border-gray-700">
              <Button
                onClick={() => setContactModal({ show: false, title: '', contacts: [] })}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
