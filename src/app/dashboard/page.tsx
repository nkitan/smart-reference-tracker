'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useProfile, useSentReferences, useReceivedReferences, useSearchReferences } from '@/hooks/useSupabase'
import { CreateReferenceModal } from '@/components/CreateReferenceModal'
import { ReferencesTable } from '@/components/ReferencesTable'
import { SearchBar } from '@/components/SearchBar'
import { NotificationBell, NotificationPanel } from '@/components/Notifications'
import { ThemeToggle } from '@/components/ThemeToggle'
import { OnCallListView } from '@/components/OnCallListView'
import { UpdateMyDepartmentOnCall } from '@/components/UpdateMyDepartmentOnCall'
import { Button } from '@/components/ui/Button'
import { Plus, LogOut, User, RefreshCw, ArrowLeft, ArrowRight, Phone } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<'sent' | 'received'>('sent')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showOnCallListView, setShowOnCallListView] = useState(false)
  const [showUpdateMyDepartment, setShowUpdateMyDepartment] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showNotifications, setShowNotifications] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  
  const { user, signOut } = useAuth()
  const queryClient = useQueryClient()
  const { data: profile, isLoading: profileLoading, error: profileError } = useProfile()
  const { data: sentReferences, isLoading: sentLoading } = useSentReferences()
  const { data: receivedReferences, isLoading: receivedLoading } = useReceivedReferences()
  
  // Search and filter functionality
  const { 
    data: filteredReferences, 
    isLoading: searchLoading,
    refetch: refetchSearch
  } = useSearchReferences(
    activeTab, 
    searchTerm,
    statusFilter !== 'ALL' ? statusFilter : undefined
  )
  
  // Use filtered results if search/filter is active, otherwise use regular references
  const displayReferences = (searchTerm || statusFilter !== 'ALL') 
    ? filteredReferences
    : activeTab === 'sent' ? sentReferences : receivedReferences
    
  const isLoading = (searchTerm || statusFilter !== 'ALL')
    ? searchLoading
    : activeTab === 'sent' ? sentLoading : receivedLoading

  const handleSearch = (term: string) => {
    setSearchTerm(term)
  }
  
  const handleFilterChange = (status: string) => {
    setStatusFilter(status)
  }
  
  // Handle refresh of data
  const handleRefresh = () => {
    refetchSearch()
    // Also refetch the base queries
    queryClient.invalidateQueries({ queryKey: ['references', 'sent', user?.id] })
    queryClient.invalidateQueries({ queryKey: ['references', 'received'] })
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const handleTabChange = (tab: 'sent' | 'received') => {
    setActiveTab(tab)
    // Reset search and filters when changing tabs
    setSearchTerm('')
    setStatusFilter('ALL')
  }

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (showMobileMenu && !target.closest('.mobile-menu-container') && !target.closest('.user-menu-button')) {
        setShowMobileMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showMobileMenu])

  // If there's a profile error, invalidate the query and retry once after a delay
  useEffect(() => {
    if (profileError) {
      const timer = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [profileError, queryClient, user?.id]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <div className="text-lg dark:text-white">Checking authentication...</div>
        </div>
      </div>
    )
  }

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <div className="text-lg dark:text-white">Loading your dashboard...</div>
        </div>
      </div>
    )
  }

  if (profileError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Profile Loading Error</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-4">
            We encountered an error loading your profile information. This may be because the database is still being set up.
          </p>
          <Button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['profile', user?.id] })}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
          >
            Retry
          </Button>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            If the problem persists, please sign out and sign in again.
          </p>
          <Button
            onClick={handleSignOut}
            className="mt-2 bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-md"
          >
            Sign Out
          </Button>
        </div>
      </div>
    )
  }

  const departmentName = (profile as { departments?: { name?: string } } | null | undefined)?.departments?.name

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4 md:py-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Smart Reference Tracker</h1>
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-200 hidden md:block">
                Welcome, Dr. {profile?.name} ({departmentName || 'Unknown Department'})
              </p>
            </div>
            <div className="flex items-center space-x-2 md:space-x-4">
              <div className="block md:hidden">
                <Button
                  onClick={() => setShowCreateModal(true)}
                  size="sm"
                  aria-label="Create new reference"
                >
                  <Plus className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="hidden md:block">
                <Button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create New Reference</span>
                </Button>
              </div>
              
              {/* View On-call list button */}
              <div className="hidden md:block">
                <Button
                  onClick={() => setShowOnCallListView(true)}
                  variant="outline"
                  className="flex items-center space-x-2 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                >
                  <Phone className="h-4 w-4" />
                  <span>View On-Call List</span>
                </Button>
              </div>
              
              <NotificationBell 
                onClick={() => setShowNotifications(!showNotifications)} 
              />
              
              <ThemeToggle />
              
              <div className="relative user-menu-container">
                <Button
                  variant="outline"
                  className="flex items-center p-2 user-menu-button dark:bg-gray-700 dark:text-white dark:border-gray-600"
                  aria-label="User menu"
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                >
                  <User className="h-5 w-5" />
                </Button>
                
                <div className={`absolute right-0 w-56 mt-2 origin-top-right bg-white dark:bg-gray-800 rounded-md shadow-lg z-10 mobile-menu-container transition-all duration-200 ${showMobileMenu ? 'opacity-100 scale-100' : 'opacity-0 scale-95 invisible'}`}>
                  <div className="py-1">
                    <div className="px-4 py-3 border-b dark:border-gray-700">
                      <div className="font-medium text-gray-900 dark:text-white">{profile?.name}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">{departmentName || 'Unknown Department'}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">{user?.email}</div>
                    </div>
                    <button
                      onClick={() => {
                        setShowOnCallListView(true);
                        setShowMobileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"
                    >
                      <Phone className="h-4 w-4 mr-2" />
                      View On-Call List
                    </button>
                    <button
                      onClick={() => {
                        setShowUpdateMyDepartment(true);
                        setShowMobileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"
                    >
                      <Phone className="h-4 w-4 mr-2" />
                      Update My Department On-Call
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign out
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-4 md:py-6 px-4 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700 mb-4 md:mb-6">
          <nav className="-mb-px flex space-x-4 md:space-x-8 overflow-x-auto pb-1">
            <button
              onClick={() => handleTabChange('sent')}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'sent'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 hover:border-gray-400 dark:hover:border-gray-500'
              }`}
            >
              <span className="flex items-center">
                <ArrowRight className="h-4 w-4 mr-1.5" />
                References I&apos;ve Sent 
                <span className="ml-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-full text-xs">
                  {sentReferences?.length || 0}
                </span>
              </span>
            </button>
            <button
              onClick={() => handleTabChange('received')}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'received'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 hover:border-gray-400 dark:hover:border-gray-500'
              }`}
            >
              <span className="flex items-center">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                References for My Department
                <span className="ml-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-full text-xs">
                  {receivedReferences?.length || 0}
                </span>
              </span>
            </button>
          </nav>
        </div>
        
        {/* Search and filters */}
        <div className="mb-4 md:mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="flex-1">
            <SearchBar 
              onSearch={handleSearch}
              onFilterChange={handleFilterChange}
            />
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center self-start md:self-auto dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          <ReferencesTable
            references={displayReferences as never[] || []}
            loading={isLoading}
            type={activeTab}
          />
        </div>
      </main>

      {/* Create Reference Modal */}
      {showCreateModal && (
        <CreateReferenceModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => setShowCreateModal(false)}
        />
      )}
      
      {/* On-Call List View Modal */}
      {showOnCallListView && (
        <OnCallListView onClose={() => setShowOnCallListView(false)} />
      )}
      
      {/* Update My Department On-Call Modal */}
      {showUpdateMyDepartment && (
        <UpdateMyDepartmentOnCall onClose={() => setShowUpdateMyDepartment(false)} />
      )}
      
      {/* Notification panel */}
      <div className="relative">
        <NotificationPanel 
          isOpen={showNotifications}
          onClose={() => setShowNotifications(false)}
          onViewAll={() => {
            setActiveTab('received')
            setShowNotifications(false)
          }}
        />
      </div>
    </div>
  )
}
