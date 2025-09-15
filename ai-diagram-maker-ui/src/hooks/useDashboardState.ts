'use client'

import { useState, useMemo } from 'react'
import { searchDiagramsAction } from '@/app/actions/dashboard-actions'
import type { 
  Diagram, 
  DashboardData, 
  WorkspaceSelection,
  DashboardFilterState 
} from '@/types/dashboard'

/**
 * Custom hook for managing dashboard state including search, filtering, and workspace selection
 */
export function useDashboardState(initialData: DashboardData) {
  // Filter state
  const [selectedWorkspace, setSelectedWorkspace] = useState<WorkspaceSelection>('recent')
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<Diagram[]>([])
  const [isSearching, setIsSearching] = useState(false)

  // Computed filtered diagrams
  const filteredDiagrams = useMemo(() => {
    if (searchTerm && searchResults.length > 0) {
      return searchResults
    }
    
    if (selectedWorkspace === 'recent') {
      return initialData.recentDiagrams
    }
    
    if (selectedWorkspace) {
      return initialData.allDiagrams.filter(
        d => d.workspace?.id === selectedWorkspace || d.workspaceId === selectedWorkspace
      )
    }
    
    return initialData.recentDiagrams
  }, [selectedWorkspace, searchTerm, searchResults, initialData])

  // Search handler
  const handleSearch = async (term: string) => {
    setSearchTerm(term)
    
    if (!term.trim()) {
      setSearchResults([])
      setIsSearching(false)
      return
    }
    
    setIsSearching(true)
    try {
      const results = await searchDiagramsAction(term)
      setSearchResults(results)
    } catch (error) {
      console.error('Search failed:', error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  // Get current section title
  const getSectionTitle = (): string => {
    if (selectedWorkspace === 'recent') return 'Recent Diagrams'
    if (selectedWorkspace) {
      const workspace = initialData.workspaces.find(w => w.id === selectedWorkspace)
      return workspace?.name || 'Workspace'
    }
    if (searchTerm) return `Search Results for "${searchTerm}"`
    return 'Recent Diagrams'
  }

  const filterState: DashboardFilterState = {
    selectedWorkspace,
    searchTerm,
    searchResults,
    isSearching
  }

  return {
    // State
    selectedWorkspace,
    searchTerm,
    searchResults,
    isSearching,
    filteredDiagrams,
    filterState,

    // Actions
    setSelectedWorkspace,
    handleSearch,
    getSectionTitle
  }
}
