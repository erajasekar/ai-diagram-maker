# Diagram Revision Viewer Implementation

## Overview
Implemented a comprehensive revision viewer system that allows users to navigate through diagram history, view previous versions, and revert to earlier revisions. The controls are integrated into the canvas header for a clean, professional appearance.

## Key Features

### 1. **Revision Navigation**
- Navigate backward/forward through diagram revisions using arrow buttons
- Compact version indicator (e.g., "v3/5") with history icon
- Disabled state for navigation buttons when at boundaries
- Positioned in header next to copy/export buttons

### 2. **Revision Viewing**
- View any previous revision by compiling its D2 code to SVG
- Revisions are compiled on-demand for optimal performance
- History icon changes to amber color when viewing old versions
- Visual feedback shows you're in history mode

### 3. **Revert Functionality**
- Compact "Revert" button appears when viewing old versions
- Creates a new revision with the old code (preserves history)
- Automatic return to latest version after revert
- Loading state with spinning icon during revert operation

### 4. **Chat Behavior**
- Chat always uses the latest diagram code, even when viewing old revisions
- When user sends a message while viewing an old revision, automatically switches back to latest
- New revisions automatically refresh the revision list
- Revisions are created from AI responses and manual edits

## Components Created

### `RevisionNavigator.tsx`
- Compact, inline revision controls for header placement
- History icon + version indicator (e.g., "v3/5")
- Previous/Next arrow buttons with tooltips
- Compact "Revert" button (only shown when not on latest)
- Amber color scheme for viewing history state
- Uses shadcn/ui components (Button, Tooltip, Separator) with product theme

### `useRevisionViewer.ts`
- Custom hook managing revision state and operations
- Loads revisions on diagram change
- Compiles D2 code for viewed revisions
- Handles navigation between revisions
- Manages revert operation
- Auto-refreshes after new revisions created

## Server Actions

### `getDiagramRevisionsAction`
- Fetches all revisions for a diagram
- Validates user access
- Returns revisions ordered by version (descending)

### `getDiagramRevisionAction`
- Fetches a specific revision by version number
- Validates user access

## Integration Points

### DiagramCanvasHeader Component
- Added optional revision navigator props
- Shows compact revision controls inline with copy/export buttons
- Controls appear when viewing saved diagram with 2+ revisions
- Separated with vertical divider for visual clarity

### DiagramCanvas Component
- Displays revision SVG when not viewing latest
- Otherwise shows the current compiled SVG
- No UI changes - clean canvas area

### DiagramChatPage Component
- Integrates `useRevisionViewer` hook
- Tracks D2 code changes to auto-refresh revision list
- Passes revision data to canvas header
- Handles revert completion by updating current code
- Auto-switches to latest when user starts chatting

## Performance Optimizations

1. **Lazy Loading**: Revisions only loaded for saved diagrams (not "new")
2. **On-Demand Compilation**: Revision D2 code only compiled when viewed
3. **Cancellation**: Previous compilation cancelled when navigating to new revision
4. **Smart Refresh**: Revisions auto-refresh when D2 code changes (new revision saved)
5. **Minimal Re-renders**: Uses refs to track code changes and prevent unnecessary refreshes

## Database Schema
Uses existing `DiagramRevision` table:
- `id`: Unique identifier
- `diagramId`: Parent diagram
- `version`: Auto-incrementing version number
- `diagramCode`: D2 code for this revision
- `changeComment`: Optional description of changes
- `createdAt`: Timestamp

## UX Details

### Visual Design
- Compact, inline controls in canvas header
- History icon with version number (e.g., "v3/5")
- Arrow buttons for intuitive navigation
- Amber color scheme when viewing history
- Vertical separator for visual grouping
- Disabled state styling for navigation boundaries
- Smooth transitions and loading states

### Control Layout (Header)
```
[Diagram Canvas] | [📜 v3/5] [←] [→] [🔄 Revert] | [📋 Copy] [⬇️ Export]
```

### User Flow
1. User opens a saved diagram
2. Makes changes via chat → revision controls appear in header
3. User clicks arrow buttons to navigate through versions
4. Canvas shows the selected revision's diagram
5. History icon turns amber when viewing old versions
6. User can click "Revert" to restore that version as latest
7. Or user can continue chatting, which auto-switches to latest

## Code Quality
- Clean, maintainable code structure
- Reusable components and hooks
- TypeScript for type safety
- Proper error handling
- Performance-optimized with refs and memoization
- Follows existing code patterns in the project
