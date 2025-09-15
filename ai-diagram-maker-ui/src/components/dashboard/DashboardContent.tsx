'use client'

import { useState, useTransition, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { 
  Search, 
  Plus, 
  MoreHorizontal, 
  FolderOpen, 
  Clock, 
  Trash2, 
  Edit2, 
  Move,
  FileText,
  Calendar,
  Brain
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarInset,
  SidebarTrigger,
  SidebarMenuAction,
} from '@/components/ui/sidebar'

import { WorkspaceDialog } from './WorkspaceDialog'
import { DiagramDialog } from './DiagramDialog'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { 
  deleteDiagramAction, 
  moveDiagramAction, 
  renameDiagramAction,
  deleteWorkspaceAction,
  searchDiagramsAction 
} from '@/app/actions/dashboard-actions'

interface Workspace {
  id: string
  name: string
  description: string | null
  diagramCount: number
  lastActivity: Date
  createdAt: Date
  updatedAt: Date
}

interface Diagram {
  id: string
  title: string
  updatedAt: Date
  createdAt: Date
  workspaceId?: string
  workspace?: {
    id: string
    name: string
  }
  revisions?: Array<{
    id: string
    version: number
    diagramCode: string
    createdAt: Date
  }>
}

interface DashboardData {
  workspaces: Workspace[]
  recentDiagrams: Diagram[]
  allDiagrams: Diagram[]
}

interface DashboardContentProps {
  initialData: DashboardData
}

export function DashboardContent({ initialData }: DashboardContentProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  
  // State management
  const [selectedWorkspace, setSelectedWorkspace] = useState<string | null>('recent')
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<Diagram[]>([])
  const [isSearching, setIsSearching] = useState(false)
  
  // Dialog states
  const [workspaceDialog, setWorkspaceDialog] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    workspace?: Workspace
  }>({ open: false, mode: 'create' })
  
  const [diagramDialog, setDiagramDialog] = useState<{
    open: boolean
    mode: 'rename' | 'move'
    diagram?: Diagram
  }>({ open: false, mode: 'rename' })
  
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean
    type: 'workspace' | 'diagram'
    item?: Workspace | Diagram
  }>({ open: false, type: 'diagram' })

  // Computed values
  const filteredDiagrams = useMemo(() => {
    if (searchTerm && searchResults.length > 0) {
      return searchResults
    }
    
    if (selectedWorkspace === 'recent') {
      return initialData.recentDiagrams
    }
    
    if (selectedWorkspace) {
      return initialData.allDiagrams.filter(d => d.workspace?.id === selectedWorkspace || d.workspaceId === selectedWorkspace)
    }
    
    // Default to recent diagrams if no workspace is selected
    return initialData.recentDiagrams
  }, [selectedWorkspace, searchTerm, searchResults, initialData])

  // Event handlers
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
    } finally {
      setIsSearching(false)
    }
  }

  const handleDeleteDiagram = (diagram: Diagram) => {
    startTransition(async () => {
      try {
        await deleteDiagramAction(diagram.id)
        router.refresh()
      } catch (error) {
        console.error('Failed to delete diagram:', error)
      }
    })
  }

  const handleDeleteWorkspace = (workspace: Workspace) => {
    startTransition(async () => {
      try {
        await deleteWorkspaceAction(workspace.id)
        if (selectedWorkspace === workspace.id) {
          setSelectedWorkspace(null)
        }
        router.refresh()
      } catch (error) {
        console.error('Failed to delete workspace:', error)
      }
    })
  }

  const handleMoveDiagram = (diagramId: string, newWorkspaceId: string) => {
    startTransition(async () => {
      try {
        await moveDiagramAction(diagramId, newWorkspaceId)
        router.refresh()
      } catch (error) {
        console.error('Failed to move diagram:', error)
      }
    })
  }

  const handleRenameDiagram = (diagramId: string, newTitle: string) => {
    startTransition(async () => {
      try {
        await renameDiagramAction(diagramId, newTitle)
        router.refresh()
      } catch (error) {
        console.error('Failed to rename diagram:', error)
      }
    })
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar>
          <SidebarHeader className="border-b p-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="font-semibold">AI Diagram Maker</span>
            </div>
          </SidebarHeader>
          
          <SidebarContent>
            {/* Recent Diagrams Section */}
            <SidebarGroup>
              <SidebarGroupLabel>Quick Access</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={selectedWorkspace === 'recent'}
                      onClick={() => setSelectedWorkspace('recent')}
                    >
                      <Clock className="w-4 h-4" />
                      <span>Recent</span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {initialData.recentDiagrams.length}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {/* Workspaces Section */}
            <SidebarGroup>
              <SidebarGroupLabel>
                Workspaces
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto h-6 w-6 p-0"
                  onClick={() => setWorkspaceDialog({ open: true, mode: 'create' })}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {initialData.workspaces.map((workspace) => (
                    <SidebarMenuItem key={workspace.id}>
                      <SidebarMenuButton
                        isActive={selectedWorkspace === workspace.id}
                        onClick={() => setSelectedWorkspace(workspace.id)}
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span className="truncate">{workspace.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {workspace.diagramCount}
                        </span>
                      </SidebarMenuButton>
                      
                      <SidebarMenuAction showOnHover>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-6 w-6 p-0 cursor-pointer">
                              <MoreHorizontal className="w-4 h-4" />
                            </div>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setWorkspaceDialog({
                                open: true,
                                mode: 'edit',
                                workspace
                              })}
                            >
                              <Edit2 className="w-4 h-4 mr-2" />
                              Rename
                            </DropdownMenuItem>
                            {workspace.name !== 'Default' && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setDeleteDialog({
                                    open: true,
                                    type: 'workspace',
                                    item: workspace
                                  })}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset>
          {/* Header */}
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            
            <div className="flex-1 flex items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search diagrams..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              
              <Button asChild>
                <Link href="/diagram/new">
                  <Plus className="w-4 h-4 mr-2" />
                  New Diagram
                </Link>
              </Button>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold">
                {selectedWorkspace === 'recent' 
                  ? 'Recent Diagrams'
                  : selectedWorkspace 
                    ? initialData.workspaces.find(w => w.id === selectedWorkspace)?.name || 'Workspace'
                    : searchTerm 
                      ? `Search Results for "${searchTerm}"`
                      : 'Recent Diagrams'
                }
              </h1>
              <p className="text-muted-foreground">
                {filteredDiagrams.length} diagram{filteredDiagrams.length !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Diagrams Grid */}
            {filteredDiagrams.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {searchTerm ? 'No diagrams found' : 'No diagrams yet'}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm 
                    ? 'Try adjusting your search terms'
                    : 'Create your first diagram to get started'
                  }
                </p>
                {!searchTerm && (
                  <Button asChild>
                    <Link href="/diagram/new">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Diagram
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredDiagrams.map((diagram) => (
                  <Card key={diagram.id} className="group hover:shadow-md transition-all duration-200 hover:scale-105 cursor-pointer">
                    <Link 
                      href={`/diagram/${diagram.id}`} 
                      className="block focus:outline-none focus-visible:outline-none"
                      aria-label={`Open diagram: ${diagram.title}`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors duration-200 relative">
                            {diagram.title}
                          </CardTitle>
                          <div onClick={(e) => e.preventDefault()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                  <MoreHorizontal className="w-4 h-4" />
                                </div>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <Link href={`/diagram/${diagram.id}`}>
                                    <FileText className="w-4 h-4 mr-2" />
                                    Open
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDiagramDialog({
                                    open: true,
                                    mode: 'rename',
                                    diagram
                                  })}
                                >
                                  <Edit2 className="w-4 h-4 mr-2" />
                                  Rename
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDiagramDialog({
                                    open: true,
                                    mode: 'move',
                                    diagram
                                  })}
                                >
                                  <Move className="w-4 h-4 mr-2" />
                                  Move to...
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setDeleteDialog({
                                    open: true,
                                    type: 'diagram',
                                    item: diagram
                                  })}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </CardHeader>
                      
                      <CardContent>
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            {diagram.workspace?.name || 'Unknown'} • {formatDistanceToNow(new Date(diagram.updatedAt), { addSuffix: true })}
                          </p>
                        </div>
                      </CardContent>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </main>
        </SidebarInset>
      </div>

      {/* Dialogs */}
      <WorkspaceDialog
        open={workspaceDialog.open}
        onOpenChange={(open) => setWorkspaceDialog(prev => ({ ...prev, open }))}
        mode={workspaceDialog.mode}
        workspace={workspaceDialog.workspace}
        onSuccess={() => router.refresh()}
      />
      
      <DiagramDialog
        open={diagramDialog.open}
        mode={diagramDialog.mode}
        diagram={diagramDialog.diagram}
        workspaces={initialData.workspaces}
        onClose={() => setDiagramDialog({ open: false, mode: 'rename' })}
        onRename={handleRenameDiagram}
        onMove={handleMoveDiagram}
      />
      
      <DeleteConfirmDialog
        open={deleteDialog.open}
        type={deleteDialog.type}
        item={deleteDialog.item}
        onClose={() => setDeleteDialog({ open: false, type: 'diagram' })}
        onConfirm={() => {
          if (deleteDialog.type === 'diagram' && deleteDialog.item) {
            handleDeleteDiagram(deleteDialog.item as Diagram)
          } else if (deleteDialog.type === 'workspace' && deleteDialog.item) {
            handleDeleteWorkspace(deleteDialog.item as Workspace)
          }
          setDeleteDialog({ open: false, type: 'diagram' })
        }}
      />
    </SidebarProvider>
  )
}
