'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, Filter, X } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface SearchBarProps {
  onSearch: (term: string) => void
  onFilterChange: (status: string) => void
}

export function SearchBar({ onSearch, onFilterChange }: SearchBarProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [currentFilter, setCurrentFilter] = useState<string>('ALL')
  const [isMobile, setIsMobile] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const filtersRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  
  // Handle responsive layout
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkIfMobile()
    window.addEventListener('resize', checkIfMobile)
    return () => window.removeEventListener('resize', checkIfMobile)
  }, [])
  
  // Handle click outside to close filters dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        filtersRef.current && 
        !filtersRef.current.contains(event.target as Node) &&
        !(event.target as Element).closest('button')?.classList.contains('filter-button')
      ) {
        setShowFilters(false)
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(searchTerm)
    
    // Focus on input after search
    if (searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }
  
  const handleFilterChange = (status: string) => {
    setCurrentFilter(status)
    onFilterChange(status)
  }
  
  const clearSearch = () => {
    setSearchTerm('')
    onSearch('')
    
    // Focus on input after clearing
    if (searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }

  const statusOptions: Array<{value: string, label: string}> = [
    { value: 'ALL', label: 'All statuses' },
    { value: 'SENT', label: 'Sent' },
    { value: 'SEEN', label: 'Seen' },
    { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
    { value: 'COMPLETE', label: 'Complete' },
  ];
  
  return (
    <div className="w-full">
      <div className="flex flex-col md:flex-row items-start md:items-center space-y-2 md:space-y-0 md:space-x-4">
        <form onSubmit={handleSubmit} className="relative flex-1 w-full">
          <Input
            ref={searchInputRef}
            type="text"
            placeholder="Search by patient name, ID, or diagnosis..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-20 w-full"
            aria-label="Search references"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute inset-y-0 right-12 pr-1 flex items-center text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="absolute inset-y-0 right-2 px-2 flex items-center text-gray-400 hover:text-gray-600"
            aria-label="Search"
          >
            <Search className="h-5 w-5" />
          </button>
        </form>
        
        <div className={`relative ${isMobile ? 'w-full' : ''}`}>
          {isMobile ? (
            <div className="w-full" ref={filtersRef}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="filter-button flex items-center w-full justify-between"
                aria-expanded={showFilters}
                aria-controls="filter-dropdown"
              >
                <div className="flex items-center">
                  <Filter className="h-4 w-4 mr-2" />
                  <span>Filter: {currentFilter === 'ALL' ? 'All Statuses' : currentFilter}</span>
                </div>
                <span>{showFilters ? '▲' : '▼'}</span>
              </Button>
              
              {showFilters && (
                <div 
                  id="filter-dropdown"
                  className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-md shadow-lg"
                >
                  <div className="py-1">
                    {statusOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          handleFilterChange(option.value);
                          setShowFilters(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-sm ${
                          currentFilter === option.value 
                            ? 'bg-blue-50 dark:bg-blue-900 text-blue-700 dark:text-blue-300' 
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2 min-w-[200px]">
              <Filter className="h-5 w-5 text-gray-400" />
              <select
                onChange={(e) => handleFilterChange(e.target.value)}
                value={currentFilter}
                className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                aria-label="Filter by status"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
      
      {(searchTerm || currentFilter !== 'ALL') && (
        <div className="mt-2 text-sm text-gray-500 flex items-center">
          <div className="flex-1">
            {searchTerm && <span>Searching for: <span className="font-medium">&quot;{searchTerm}&quot;</span></span>}
            {currentFilter !== 'ALL' && (
              <span className="ml-1">
                {searchTerm ? ' with' : 'Filtering by'} status: <span className="font-medium">{currentFilter}</span>
              </span>
            )}
          </div>
          {(searchTerm || currentFilter !== 'ALL') && (
            <button 
              onClick={() => {
                setSearchTerm('');
                setCurrentFilter('ALL');
                onSearch('');
                onFilterChange('ALL');
              }}
              className="text-xs text-blue-600 hover:text-blue-800 ml-2"
            >
              Reset filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
