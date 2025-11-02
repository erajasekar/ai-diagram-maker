/**
 * Dashboard-related type definitions
 * 
 * This file contains all types used across dashboard components to ensure
 * consistency and avoid duplication.
 */

// ============================================================================
// Core Entity Types
// ============================================================================

/**
 * Basic workspace type (matches Prisma schema)
 * Used for simple operations like dropdown lists
 */
export interface BasicWorkspace {
  id: string
  name: string
  description: string | null
  createdAt: Date
  updatedAt: Date
}

/**
 * Workspace entity type with computed stats
 * Used for dashboard views that need diagram counts and activity data
 */
export interface Workspace extends BasicWorkspace {
  diagramCount: number
  lastActivity: Date
}

/**
 * Minimal workspace reference for diagram entities
 * Only includes essential fields to reduce payload size
 */
export type WorkspaceReference = Pick<BasicWorkspace, 'id' | 'name'>

/**
 * Diagram revision type
 * Represents a version of a diagram's code
 * Note: diagramCode can be null when stored in source control
 */
export interface DiagramRevision {
  id: string
  version: number
  diagramCode: string | null
  createdAt: Date
}

/**
 * Diagram entity type
 * Represents a single diagram with its metadata and relationships
 */
export interface Diagram {
  id: string
  title: string
  updatedAt: Date
  createdAt: Date
  workspaceId?: string
  workspace?: WorkspaceReference
  revisions?: DiagramRevision[]
}

// ============================================================================
// Dashboard Data Types
// ============================================================================

/**
 * Dashboard data container type
 * Contains all data needed to render the dashboard
 */
export interface DashboardData {
  workspaces: Workspace[]
  recentDiagrams: Diagram[]
  allDiagrams: Diagram[]
}

// ============================================================================
// Dialog State Types
// ============================================================================

/**
 * Workspace dialog state type
 * Manages the state of workspace creation/editing dialog
 */
export interface WorkspaceDialogState {
  open: boolean
  mode: 'create' | 'edit'
  workspace?: Workspace
}

/**
 * Diagram dialog state type
 * Manages the state of diagram rename/move dialog
 */
export interface DiagramDialogState {
  open: boolean
  mode: 'rename' | 'move'
  diagram?: Diagram
}

/**
 * Delete confirmation dialog state type
 * Manages the state of delete confirmation dialog
 */
export interface DeleteDialogState {
  open: boolean
  type: 'workspace' | 'diagram'
  item?: Workspace | Diagram
}

// ============================================================================
// Component Props Types
// ============================================================================

/**
 * Dashboard content component props
 */
export interface DashboardContentProps {
  initialData: DashboardData
}

/**
 * Workspace dialog component props
 */
export interface WorkspaceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  workspace?: BasicWorkspace
  onSuccess?: (workspace?: BasicWorkspace) => void
}

/**
 * Diagram dialog component props
 */
export interface DiagramDialogProps {
  open: boolean
  mode: 'rename' | 'move'
  diagram?: Diagram
  workspaces: Workspace[]
  onClose: () => void
  onRename: (diagramId: string, newTitle: string) => void
  onMove: (diagramId: string, newWorkspaceId: string) => void
}

/**
 * Delete confirmation dialog component props
 */
export interface DeleteConfirmDialogProps {
  open: boolean
  type: 'workspace' | 'diagram'
  item?: Workspace | Diagram
  onClose: () => void
  onConfirm: () => void
}

// ============================================================================
// Form Data Types
// ============================================================================

/**
 * Workspace form data type
 * Used for workspace creation/editing forms
 */
export interface WorkspaceFormData {
  name: string
  description: string
}

/**
 * Form error type
 * Generic type for form validation errors
 */
export interface FormErrors {
  [key: string]: string | undefined
  general?: string
}

// ============================================================================
// Filter and Search Types
// ============================================================================

/**
 * Dashboard filter state type
 * Manages filtering and search state
 */
export interface DashboardFilterState {
  selectedWorkspace: string | null
  searchTerm: string
  searchResults: Diagram[]
  isSearching: boolean
}

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Type guard to check if an item is a Workspace
 */
export function isWorkspace(item: Workspace | Diagram): item is Workspace {
  return 'diagramCount' in item
}

/**
 * Type guard to check if an item is a Diagram
 */
export function isDiagram(item: Workspace | Diagram): item is Diagram {
  return 'title' in item
}

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Type for items that can be deleted (Workspace or Diagram)
 */
export type DeletableItem = Workspace | Diagram

/**
 * Type for workspace selection (null, 'recent', or workspace ID)
 */
export type WorkspaceSelection = string | null

/**
 * Type for dialog modes
 */
export type DialogMode = 'create' | 'edit' | 'rename' | 'move'

/**
 * Type for entity types that can be deleted
 */
export type EntityType = 'workspace' | 'diagram'
