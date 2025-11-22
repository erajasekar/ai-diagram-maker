# Phase 6: Connection Management - Implementation Guide

**Feature**: Connection Management UI  
**Priority**: P2  
**Status**: Ready to Implement  
**Estimated Effort**: 3-4 days  
**Tasks**: T030-T045 (16 tasks, 8 can parallelize)

---

## Overview

Build a dedicated page where users can view and manage all their connected GitHub accounts, see which repositories and workspaces use each connection, and disconnect accounts when needed.

### Why This Matters

Currently, users can:
- ✅ Connect GitHub accounts via chat interface
- ✅ Select repositories and generate diagrams
- ✅ Change repositories via dropdown

But users **cannot**:
- ❌ See all their connected GitHub accounts in one place
- ❌ View which workspaces use which connections
- ❌ Disconnect accounts through the UI
- ❌ Understand the impact of disconnecting an account

**This feature provides transparency and control over GitHub integrations.**

---

## What Already Exists

### Server Actions (Fully Functional)
1. **getSourceControlConnectionsAction()** - Returns all user connections with repository counts
2. **disconnectSourceControlConnectionAction()** - Marks connection inactive, returns affected workspace count
3. **initiateGitHubAppInstallAction()** - Generates GitHub App installation URL

### Components (Reusable)
1. **GitHubAppInstallDialog** - For connecting additional accounts
2. **RepositorySelector** - Reference for repository display patterns
3. **Shadcn Components** - Card, AlertDialog, Badge, Button, Skeleton, Toast

### Data Model (Complete)
- SourceControlConnection table with userId, provider, displayName, installationId
- SourceControlRepository table with connection relationships
- WorkspaceSourceControlSettings table with workspace associations

---

## Implementation Roadmap

### Phase 1: Core Structure (Day 1)

#### T030: Create Connections Page
**File**: `src/app/account/connections/page.tsx`

```typescript
import { getSourceControlConnectionsAction } from '@/app/actions/source-control-actions'
import { ConnectionCard } from '@/components/github/connection-card'
import { EmptyConnectionsState } from '@/components/github/empty-connections-state'

export default async function ConnectionsPage() {
  const result = await getSourceControlConnectionsAction()
  
  return (
    <div className="container max-w-5xl py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">GitHub Connections</h1>
        <p className="text-muted-foreground mt-2">
          Manage your connected GitHub accounts and repositories
        </p>
      </header>
      
      {result.success && result.data.length === 0 ? (
        <EmptyConnectionsState />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {result.data?.map((connection) => (
            <ConnectionCard key={connection.id} connection={connection} />
          ))}
        </div>
      )}
    </div>
  )
}
```

**What to include**:
- Server component fetching connections on load
- Header with title and description
- "Connect GitHub" button (top right)
- Grid layout for connection cards (responsive)
- Empty state when no connections
- Loading state (Suspense boundary)

#### T031: Add Navigation Link
**File**: `src/app/account/AccountContent.tsx`

Add navigation item:
```typescript
<nav>
  <NavItem href="/account" icon={User}>Account</NavItem>
  <NavItem href="/account/connections" icon={Github}>Connections</NavItem>
  {/* ... other items */}
</nav>
```

---

### Phase 2: Core Components (Days 1-2, Parallel)

#### T032: ConnectionCard Component
**File**: `src/components/github/connection-card.tsx`

```typescript
interface ConnectionCardProps {
  connection: Connection // from @/types/source-control
}

export function ConnectionCard({ connection }: ConnectionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <Github className="w-5 h-5" />
          <div>
            <CardTitle>{connection.displayName}</CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <StatusIndicator status={connection.isActive} />
              {connection.repositoryCount} repositories
            </CardDescription>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <ChevronUp /> : <ChevronDown />}
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDisconnect}
            disabled={isDisconnecting}
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent>
          <ConnectionDetails connectionId={connection.id} />
        </CardContent>
      )}
    </Card>
  )
}
```

**Features**:
- GitHub icon and connection display name
- Active/inactive status indicator (colored dot + text)
- Repository count badge
- Last updated timestamp
- Expand/collapse button
- Disconnect button (shows confirmation)
- Loading state during disconnect

**Styling**:
- Use theme colors (text-primary, bg-muted, border-border)
- Match existing card patterns from account page
- Hover effects on buttons
- Destructive variant for disconnect

#### T033: ConnectionDetails Component
**File**: `src/components/github/connection-details.tsx`

```typescript
interface ConnectionDetailsProps {
  connectionId: string
}

export function ConnectionDetails({ connectionId }: ConnectionDetailsProps) {
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  
  useEffect(() => {
    loadRepositories()
  }, [connectionId])
  
  return (
    <div className="space-y-4 pt-4 border-t">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Repositories</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw className={cn("w-3 h-3", isRefreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>
      
      <div className="space-y-2">
        {repositories.map((repo) => (
          <div key={repo.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50">
            <div className="flex items-center gap-2">
              {repo.isPrivate ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span className="text-sm">{repo.fullName}</span>
            </div>
            <a
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground hover:text-primary"
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ))}
      </div>
      
      <WorkspaceAssociations connectionId={connectionId} />
    </div>
  )
}
```

**Features**:
- Repository list with privacy indicators
- Clickable GitHub links
- Refresh button to sync from GitHub API
- Loading state during refresh
- Empty state if no repositories
- Embedded WorkspaceAssociations component

#### T034: WorkspaceAssociations Component
**File**: `src/components/github/workspace-associations.tsx`

```typescript
interface WorkspaceAssociationsProps {
  connectionId: string
}

export function WorkspaceAssociations({ connectionId }: WorkspaceAssociationsProps) {
  const [workspaces, setWorkspaces] = useState<WorkspaceAssociation[]>([])
  
  useEffect(() => {
    loadWorkspaceAssociations()
  }, [connectionId])
  
  if (workspaces.length === 0) {
    return (
      <div className="text-sm text-muted-foreground italic">
        No workspaces using repositories from this connection
      </div>
    )
  }
  
  return (
    <div className="space-y-3 pt-4 border-t">
      <h4 className="text-sm font-medium">Used by Workspaces</h4>
      
      <div className="space-y-2">
        {workspaces.map((ws) => (
          <div key={ws.workspaceId} className="flex items-center justify-between p-2 rounded-md bg-muted/30">
            <div>
              <Link href={`/workspace/${ws.workspaceId}`} className="text-sm font-medium hover:underline">
                {ws.workspaceName}
              </Link>
              <p className="text-xs text-muted-foreground">{ws.repositoryFullName}</p>
            </div>
            <Button variant="ghost" size="sm">
              Change
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
```

**Features**:
- List of workspaces using repos from this connection
- Workspace name with link
- Associated repository name
- "Change Repository" button per workspace
- Empty state if no workspaces

---

### Phase 3: Actions & Dialogs (Day 2)

#### T036: Create getConnectionWithRepositoriesAndWorkspaces Action
**File**: `src/app/actions/source-control-actions.ts`

```typescript
export async function getConnectionWithRepositoriesAndWorkspacesAction(
  connectionId: string
): Promise<ActionResult<ConnectionWithDetails>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return { success: false, error: 'You must be logged in' }
    }
    
    // Get connection with authorization
    const connection = await getSourceControlConnection(connectionId, userId)
    if (!connection) {
      return { success: false, error: 'Connection not found' }
    }
    
    // Get repositories
    const repositories = await getRepositoriesForConnection(connectionId)
    
    // Get workspace associations for each repository
    const workspaceAssociations = await Promise.all(
      repositories.map(async (repo) => {
        const settings = await getWorkspacesByRepository(repo.id)
        return settings.map((s) => ({
          workspaceId: s.workspaceId,
          workspaceName: s.workspace.name,
          repositoryId: repo.id,
          repositoryFullName: repo.fullName,
        }))
      })
    )
    
    return {
      success: true,
      data: {
        connection,
        repositories,
        workspaceAssociations: workspaceAssociations.flat(),
      },
    }
  } catch (error) {
    console.error('RAJA: Error fetching connection details:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch connection details',
    }
  }
}
```

#### T037: Disconnect Confirmation Dialog
**File**: `src/components/github/disconnect-connection-dialog.tsx`

```typescript
interface DisconnectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  connectionName: string
  affectedWorkspaces: number
  onConfirm: () => Promise<void>
}

export function DisconnectConnectionDialog({
  open,
  onOpenChange,
  connectionName,
  affectedWorkspaces,
  onConfirm,
}: DisconnectDialogProps) {
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  
  const handleConfirm = async () => {
    setIsDisconnecting(true)
    try {
      await onConfirm()
      toast.success('Connection disconnected successfully')
      onOpenChange(false)
    } catch (error) {
      toast.error('Failed to disconnect connection')
    } finally {
      setIsDisconnecting(false)
    }
  }
  
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect GitHub Account?</AlertDialogTitle>
          <AlertDialogDescription>
            You're about to disconnect <strong>{connectionName}</strong>.
            
            {affectedWorkspaces > 0 && (
              <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5" />
                  <div className="text-sm">
                    <strong className="text-yellow-900 dark:text-yellow-100">
                      {affectedWorkspaces} workspace{affectedWorkspaces !== 1 ? 's' : ''}
                    </strong>{' '}
                    currently use repositories from this connection.
                    They will need to be reconfigured.
                  </div>
                </div>
              </div>
            )}
            
            <p className="mt-3">
              You can always reconnect this account later.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDisconnecting}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isDisconnecting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDisconnecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Disconnecting...
              </>
            ) : (
              'Disconnect'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

**Features**:
- Clear warning about disconnection
- Show count of affected workspaces with visual warning
- Explain impact and recovery path
- Require explicit confirmation
- Show loading state during disconnection
- Toast notification on success/failure

---

### Phase 4: Empty State & Additional Features (Day 3)

#### T038: Empty Connections State
**File**: `src/components/github/empty-connections-state.tsx`

```typescript
export function EmptyConnectionsState() {
  const [isConnecting, setIsConnecting] = useState(false)
  
  const handleConnect = async () => {
    setIsConnecting(true)
    try {
      const result = await initiateGitHubAppInstallAction()
      if (result.success && result.data?.installUrl) {
        window.location.href = result.data.installUrl
      }
    } catch (error) {
      toast.error('Failed to initiate GitHub connection')
      setIsConnecting(false)
    }
  }
  
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
          <Github className="w-10 h-10 text-muted-foreground" />
        </div>
        
        <h3 className="text-xl font-semibold mb-2">
          No GitHub Connections
        </h3>
        
        <p className="text-muted-foreground max-w-md mb-6">
          Connect your GitHub account to generate diagrams from private repositories.
          Your tokens are never stored and you control which repositories we can access.
        </p>
        
        <div className="flex flex-col gap-3 text-sm text-muted-foreground mb-8">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            Access private repositories securely
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            Automatic repository synchronization
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-primary" />
            One-time setup, reuse across workspaces
          </div>
        </div>
        
        <Button
          size="lg"
          onClick={handleConnect}
          disabled={isConnecting}
        >
          {isConnecting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Connecting...
            </>
          ) : (
            <>
              <Github className="w-4 h-4 mr-2" />
              Connect GitHub Account
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
```

**Features**:
- Friendly message explaining purpose
- Benefits of connecting GitHub
- Large, prominent "Connect GitHub" button
- Loading state during connection initiation
- Visual icon/illustration
- Trust-building messaging

---

### Phase 5: Polish (Days 3-4)

#### T040-T042: Status Indicators, Error Handling, Loading States

**Status Indicators**:
```typescript
function StatusIndicator({ status }: { status: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={cn(
        "w-2 h-2 rounded-full",
        status ? "bg-green-500" : "bg-gray-400"
      )} />
      <span className="text-xs">{status ? "Active" : "Disconnected"}</span>
    </div>
  )
}
```

**Loading Skeleton**:
```typescript
function ConnectionCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Skeleton className="w-5 h-5 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-5 w-32 mb-2" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      </CardHeader>
    </Card>
  )
}
```

**Error Handling**:
```typescript
// Handle failed repository fetch
if (error?.message.includes('401')) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="w-4 h-4" />
      <AlertTitle>Connection Expired</AlertTitle>
      <AlertDescription>
        Please reconnect your GitHub account to continue accessing repositories.
        <Button variant="outline" size="sm" className="mt-2">
          Reconnect Account
        </Button>
      </AlertDescription>
    </Alert>
  )
}
```

#### T043: Toast Notifications

Use Sonner/shadcn Toast for all actions:
```typescript
// Success cases
toast.success('GitHub account connected successfully')
toast.success(`Connection disconnected. ${count} workspaces affected.`)

// Error cases
toast.error('Failed to disconnect connection')
toast.error('Failed to load repositories. Please try again.')

// Info cases
toast.info('Refreshing repositories from GitHub...')
```

#### T044: Documentation & Help

Add info banner at top of page:
```typescript
<Alert className="mb-6">
  <Info className="w-4 h-4" />
  <AlertTitle>About GitHub Connections</AlertTitle>
  <AlertDescription>
    Connected GitHub accounts allow you to access private repositories for diagram generation.
    You control which repositories we can access, and you can disconnect at any time.
    {' '}
    <a href="/docs/github-connections" className="underline">Learn more</a>
  </AlertDescription>
</Alert>
```

#### T045: Responsive Design

```typescript
// Mobile: Stack vertically
<div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-2">
  {connections.map(...)}
</div>

// Connection card responsive layout
<CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
  {/* Content */}
</CardHeader>
```

---

## Testing Checklist

### Functional Tests
- [ ] Page loads successfully
- [ ] All connections display correctly
- [ ] Connection cards show accurate metadata
- [ ] Repository count is correct
- [ ] Expand/collapse works smoothly
- [ ] Repository list loads when expanded
- [ ] Privacy indicators show correctly (lock icons)
- [ ] Repository URLs are clickable and correct
- [ ] Refresh button updates repository list
- [ ] Workspace associations display correctly
- [ ] Workspace names link to correct workspaces
- [ ] Disconnect button triggers confirmation dialog
- [ ] Confirmation dialog shows affected workspace count
- [ ] Disconnect completes successfully
- [ ] UI updates after disconnection
- [ ] Toast notifications appear for all actions
- [ ] "Connect GitHub" button works (empty state)
- [ ] "Connect Another Account" button works (non-empty state)
- [ ] Navigation link works from account menu
- [ ] Empty state displays for new users

### Error Handling
- [ ] 401 error shows reconnect prompt
- [ ] 403 error shows permission error
- [ ] 404 error shows repository not found
- [ ] Network errors show retry option
- [ ] Failed disconnection shows error message
- [ ] Invalid connection ID handled gracefully
- [ ] Rate limit errors display appropriately

### UX & Polish
- [ ] Loading skeletons show while fetching
- [ ] Spinner shows during disconnection
- [ ] All buttons have proper loading states
- [ ] Status indicators have tooltips
- [ ] Help documentation is accessible
- [ ] Info banner provides guidance
- [ ] All interactive elements have hover states
- [ ] Focus states are visible (accessibility)
- [ ] Mobile layout works correctly
- [ ] Tablet layout works correctly
- [ ] Desktop layout works correctly
- [ ] Dark mode styling is correct
- [ ] Theme colors are consistent

### Performance
- [ ] Page loads in <2 seconds
- [ ] Repository list loads in <1 second
- [ ] Disconnect completes in <1 second
- [ ] No unnecessary re-renders
- [ ] Proper memoization where needed

---

## Implementation Tips

### Do's ✅
- Use existing shadcn components for consistency
- Follow theme color patterns (text-primary, bg-muted, etc.)
- Add loading states for all async operations
- Show toast notifications for all user actions
- Handle all error cases with clear messages
- Make dangerous actions (disconnect) require confirmation
- Use Suspense boundaries for server components
- Add proper TypeScript types for all props
- Test on mobile, tablet, and desktop
- Use semantic HTML for accessibility

### Don'ts ❌
- Don't skip loading states
- Don't use hardcoded colors (use theme variables)
- Don't forget error handling
- Don't make users guess what happened (always provide feedback)
- Don't expose technical errors to users (map to friendly messages)
- Don't allow disconnection without confirmation
- Don't forget to revalidate paths after mutations
- Don't skip TypeScript type checking
- Don't ignore mobile responsiveness
- Don't forget accessibility (aria labels, keyboard navigation)

---

## Estimated Timeline

| Day | Tasks | Focus |
|-----|-------|-------|
| **Day 1** | T030-T032 | Page structure + ConnectionCard |
| **Day 2** | T033-T037 | ConnectionDetails, WorkspaceAssociations, Dialogs |
| **Day 3** | T038-T042 | Empty state, error handling, loading states |
| **Day 4** | T043-T045 | Polish, testing, documentation |

**Total**: 3-4 days for complete implementation and testing

---

## Success Criteria

Phase 6 is complete when:

1. ✅ Page accessible from account navigation
2. ✅ All connections displayed with accurate data
3. ✅ Users can expand to see repositories
4. ✅ Users can see workspace associations
5. ✅ Users can disconnect with confirmation
6. ✅ Warning shows affected workspace count
7. ✅ Empty state guides new users
8. ✅ "Connect GitHub" allows adding accounts
9. ✅ All error cases handled gracefully
10. ✅ Loading states present for all async operations
11. ✅ Toast notifications for all actions
12. ✅ Responsive on mobile, tablet, desktop
13. ✅ All tests passing
14. ✅ Documentation updated

---

## Resources

- **Tasks File**: `specs/001-private-repo-support/tasks.md`
- **Implementation Status**: `docs/private-repo-implementation-status.md`
- **Existing Actions**: `src/app/actions/source-control-actions.ts`
- **Type Definitions**: `src/types/source-control.ts`
- **Reusable Components**: `src/components/github/`
- **Shadcn Docs**: https://ui.shadcn.com/

---

**Ready to Start**: All prerequisites are in place. Server actions exist. Data model is complete. Components can be built independently. Let's build a great connection management experience! 🚀

