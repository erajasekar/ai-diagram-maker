# Left Sidebar Redesign Requirements

## Overview

Redesign the diagram chat interface to move workspace selection, view mode toggle, and new diagram button from the horizontal chat header into a professional left sidebar navigation.

## Current State

### Current Layout
- **Location**: `src/components/DiagramChatPage.tsx` (main component)
- **Header Component**: `src/components/chat/ChatHeader.tsx`
- **Current Structure**: Horizontal header with three elements:
  1. Workspace dropdown (left)
  2. Chat/Code toggle (center)
  3. New Diagram button (right)

### Current Components Being Used
- `WorkspaceSelector` - `/src/components/workspace/WorkspaceSelector.tsx` (uses Shadcn Select)
- `ViewModeToggle` - `/src/components/ui/ViewModeToggle.tsx`
- `ChatHeader` - `/src/components/chat/ChatHeader.tsx`

### Existing Sidebar Reference
- **Dashboard Sidebar**: `src/components/dashboard/sidebar/DashboardSidebar.tsx`
- Uses Shadcn `Sidebar`, `SidebarContent`, `SidebarGroup` components
- Good reference for structure and styling patterns

---

## Design Requirements

### 1. Sidebar Structure (Top to Bottom)

```
┌────────────────────────────┐  280px width
│                            │
│  WORKSPACE                 │  ← Section Label
│  ┌──────────────────────┐  │
│  │ 📁  Workspace...   ▼ │  │  ← Workspace Selector
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ ➕  New Diagram      │  │  ← Primary Action Button
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ 📝  Code             │  │  ← View Mode Toggle (shows opposite of current mode)
│  └──────────────────────┘  │
│                            │
└────────────────────────────┘
```

**Note:** The view mode toggle shows only ONE button - the opposite of the current mode:
- When in Chat mode → Shows "📝 Code" button
- When in Code mode → Shows "💬 Chat" button

### 2. Workspace Selector

**Requirements:**
- Use **DropdownMenu** (Radix/Shadcn) instead of Select component
- **Why**: No "create new workspace" option needed, cleaner navigation UX
- **Trigger Style**: Button-like with icon + truncated text + chevron
- **Truncation**: 
  - Text truncates with ellipsis (`text-overflow: ellipsis`)
  - Full workspace name shown in tooltip on hover
  - Full workspace names visible in dropdown menu (menu can be wider than trigger)
- **Menu Content**:
  - Radio indicators (filled circle for active workspace)
  - Full workspace names (can wrap if needed)
  - Folder icon before each workspace name
  - Menu width: 280px-400px (can be wider than sidebar)
- **Locked State**: When editing existing diagram, show lock icon and disable dropdown
- **Layout**: Horizontal - Icon + Label side-by-side

**Component Structure:**
```tsx
<DropdownMenu>
  <DropdownMenuTrigger>
    {/* Folder icon + truncated name + chevron */}
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuLabel>Switch Workspace</DropdownMenuLabel>
    <DropdownMenuSeparator />
    <DropdownMenuRadioGroup>
      {/* Radio items with folder icons */}
    </DropdownMenuRadioGroup>
  </DropdownMenuContent>
</DropdownMenu>
```

### 3. New Diagram Button

**Requirements:**
- Primary button style with gradient (keep existing styling)
- Icon + Label horizontal layout
- Full width within sidebar
- Plus icon + "New Diagram" text
- Same onClick behavior as current implementation

### 4. View Mode Toggle

**Requirements:**
- **Single toggle button** that shows the OPPOSITE of current mode
- If current mode is Chat → Show "Code" button
- If current mode is Code → Show "Chat" button
- Button switches to the other mode when clicked
- Icon + Label horizontal layout
- Icons:
  - Chat: `MessageSquare` from lucide-react
  - Code: `Code` from lucide-react
- Secondary button style (not primary gradient)
- Hover effect on interaction
- Full width within sidebar

**Behavior:**
```tsx
// When viewMode === "chat"
<Button onClick={() => onViewModeChange("code")}>📝 Code</Button>

// When viewMode === "code"
<Button onClick={() => onViewModeChange("chat")}>💬 Chat</Button>
```

### 5. Spacing & Visual Hierarchy

**Spacing System:**
- Section label to content: 8px
- Between sections: 16-24px
- Sidebar padding: 16px (p-4)
- Button padding: 12px horizontal, 8px vertical (px-3 py-2)

**Typography:**
- Section labels: 11px, uppercase, letter-spacing, text-muted-foreground
- Button text: 14px, medium weight
- Workspace name: 14px, truncate

**Colors:**
- Follow existing theme variables
- Primary button (New Diagram): Keep existing gradient
- View mode toggle: Secondary button style (`variant="outline"` or `variant="secondary"`)
- Hover states: `hover:bg-accent/50`

### 6. Icons + Labels Layout

**Critical Rule:** Always use **horizontal layout** (icon + label side-by-side)

**Why:**
- Industry standard (Figma, VS Code, Notion, Slack)
- Better scannability - eyes scan left-to-right
- Faster comprehension
- More professional appearance
- Better for long labels

**Implementation Pattern:**
```tsx
<div className="flex items-center gap-2">
  <Icon className="w-4 h-4 shrink-0" />
  <span className="truncate flex-1">Label</span>
</div>
```

### 7. Long Workspace Names Handling

**Solution: Truncation + Tooltip + Wide Menu**

1. **Trigger**: Truncate with CSS ellipsis
2. **Tooltip**: Show full name on hover (Shadcn Tooltip)
3. **Menu**: Show full names (menu can be 320px-400px wide)
4. **CSS**:
```css
.workspace-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}
```

---

## Technical Requirements

### 1. Functionality Preservation

**CRITICAL: All existing features must work exactly as before**

- ✅ Workspace selection and switching
- ✅ Workspace creation (via dialog, not in menu)
- ✅ New diagram creation
- ✅ View mode switching (Chat ↔ Code)
- ✅ Workspace locking for existing diagrams
- ✅ All existing props and callbacks must work
- ✅ Integration with hooks:
  - `useWorkspaceSelector`
  - `useChatInterface`
  - Other existing hooks

### 2. Code Quality

**Maintainability:**
- Create reusable components for sidebar elements
- Follow existing project patterns (see dashboard sidebar)
- Use TypeScript with proper interfaces
- Clear prop types and documentation
- Consistent naming conventions

**Component Reusability:**
- Extract reusable sidebar components where appropriate
- Follow single responsibility principle
- Make components composable

**File Structure:**
```
src/components/
  diagram-editor/
    DiagramEditorSidebar.tsx       (new - main sidebar)
    WorkspaceSelector.tsx           (new - dropdown menu version)
    ViewModeToggle.tsx              (new - single toggle button)
    NewDiagramButton.tsx            (new - extracted button)
```

### 3. Shadcn Components to Use

**Required Shadcn Components:**
- `DropdownMenu` - For workspace selection
  - `DropdownMenuTrigger`
  - `DropdownMenuContent`
  - `DropdownMenuLabel`
  - `DropdownMenuSeparator`
  - `DropdownMenuRadioGroup`
  - `DropdownMenuRadioItem`
- `Tooltip` - For showing full workspace names
  - `TooltipProvider`
  - `Tooltip`
  - `TooltipTrigger`
  - `TooltipContent`
- `Button` - For all clickable elements
- `Sidebar` components (optional, or use simple div structure)
  - `Sidebar`
  - `SidebarContent`
  - `SidebarGroup`
  - `SidebarGroupLabel`

**Icons (lucide-react):**
- `Folder` - Workspace icon
- `Plus` - New diagram button
- `MessageSquare` - Chat view mode
- `Code` - Code view mode
- `ChevronDown` - Workspace dropdown indicator
- `Lock` - Locked workspace indicator

### 4. Layout Integration

**Current Layout Structure:**
```tsx
// DiagramChatPage.tsx
<div className="flex bg-background flex-col">
  <div className="flex flex-1">
    {/* Left Panel - Chat Interface (1/3 or 1/2 width) */}
    <div className={`${viewMode === "chat" ? "w-1/3" : "w-1/2"}`}>
      <ChatHeader /> {/* THIS WILL BE REMOVED */}
      <ChatInterface />
    </div>
    
    {/* Right Panel - Canvas (2/3 or 1/2 width) */}
    <div className={`${viewMode === "chat" ? "w-2/3" : "w-1/2"}`}>
      <DiagramCanvas />
    </div>
  </div>
</div>
```

**New Layout Structure:**
```tsx
// DiagramChatPage.tsx
<div className="flex bg-background flex-col">
  <div className="flex flex-1">
    {/* NEW: Left Sidebar - Navigation (280px fixed) */}
    <DiagramEditorSidebar />
    
    {/* Middle Panel - Chat Interface (flexible) */}
    <div className="flex-1 min-w-0">
      {/* ChatHeader REMOVED - controls moved to sidebar */}
      <ChatInterface />
    </div>
    
    {/* Right Panel - Canvas (flexible) */}
    <div className="flex-1 min-w-0">
      <DiagramCanvas />
    </div>
  </div>
</div>
```

### 5. Responsive Behavior

**Width Calculations:**
- Sidebar: `280px` fixed width
- Chat panel: `flex-1` (flexible)
- Canvas panel: `flex-1` (flexible)
- Both chat and canvas split remaining space equally

**Note:** Responsive/mobile optimization is NOT required for this iteration. Focus on desktop experience (1440px+ screens).

---

## Component Specifications

### DiagramEditorSidebar Component

**File:** `src/components/diagram-editor/DiagramEditorSidebar.tsx`

**Props:**
```typescript
interface DiagramEditorSidebarProps {
  // Workspace props
  workspaces: BasicWorkspace[];
  currentWorkspace: BasicWorkspace | null;
  onWorkspaceChange: (workspaceId: string) => void;
  onWorkspaceCreated: (workspace?: BasicWorkspace) => void;
  isWorkspaceLoading: boolean;
  isNewDiagram: boolean;
  
  // View mode props
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  
  // New diagram action
  onNewDiagram: () => void;
}
```

**Structure:**
```tsx
export function DiagramEditorSidebar({ ... }: DiagramEditorSidebarProps) {
  return (
    <div className="w-[280px] border-r border-border bg-sidebar flex flex-col">
      <div className="p-4 space-y-6">
        {/* Workspace Section */}
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wide text-muted-foreground">
            Workspace
          </label>
          <WorkspaceSelector {...workspaceProps} />
        </div>

        {/* New Diagram Button */}
        <NewDiagramButton onClick={onNewDiagram} />

        {/* View Mode Toggle - Single button showing opposite mode */}
        <ViewModeToggle 
          viewMode={viewMode} 
          onViewModeChange={onViewModeChange} 
        />
      </div>
    </div>
  );
}
```

### WorkspaceSelector Component

**File:** `src/components/diagram-editor/WorkspaceSelector.tsx`

**Key Features:**
- Uses DropdownMenu (not Select)
- Truncation with tooltip
- Radio indicators in menu
- Full workspace names in dropdown
- Lock icon when disabled

**Props:**
```typescript
interface WorkspaceSelectorProps {
  workspaces: BasicWorkspace[];
  currentWorkspace: BasicWorkspace | null;
  onWorkspaceChange: (workspaceId: string) => void;
  onWorkspaceCreated?: (workspace?: BasicWorkspace) => void;
  disabled?: boolean;
}
```

### ViewModeToggle Component

**File:** `src/components/diagram-editor/ViewModeToggle.tsx`

**Key Features:**
- Single toggle button (not a group)
- Shows opposite of current mode
- Icon + label horizontal
- Secondary button styling
- Switches mode on click

**Props:**
```typescript
interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}
```

**Implementation Example:**
```tsx
export function ViewModeToggle({ viewMode, onViewModeChange }: ViewModeToggleProps) {
  const isChat = viewMode === "chat";
  
  return (
    <Button
      variant="outline"
      className="w-full justify-start"
      onClick={() => onViewModeChange(isChat ? "code" : "chat")}
    >
      <div className="flex items-center gap-2">
        {isChat ? (
          <>
            <Code className="w-4 h-4" />
            <span>Code</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4" />
            <span>Chat</span>
          </>
        )}
      </div>
    </Button>
  );
}
```

### NewDiagramButton Component

**File:** `src/components/diagram-editor/NewDiagramButton.tsx`

**Key Features:**
- Primary gradient styling
- Icon + label horizontal
- Full width

**Props:**
```typescript
interface NewDiagramButtonProps {
  onClick: () => void;
}
```

---

## Implementation Steps

### Phase 1: Create New Components

1. Create `src/components/diagram-editor/` directory
2. Implement `WorkspaceSelector.tsx` (DropdownMenu version)
3. Implement `ViewModeToggle.tsx` (Single toggle button)
4. Implement `NewDiagramButton.tsx` (Extracted button)
5. Implement `DiagramEditorSidebar.tsx` (Main sidebar container)

### Phase 2: Update Main Component

1. Update `DiagramChatPage.tsx`:
   - Add `DiagramEditorSidebar` to layout
   - Remove `ChatHeader` component
   - Update layout structure (3 columns: sidebar + chat + canvas)
   - Pass all required props to sidebar
2. Keep `ChatHeader.tsx` for reference but it won't be used

### Phase 3: Testing & Refinement

1. Test all workspace operations:
   - Switching workspaces
   - Creating new workspace (dialog flow)
   - Workspace locking for existing diagrams
2. Test view mode switching
3. Test new diagram creation
4. Test long workspace names (truncation + tooltip)
5. Verify responsive width behavior
6. Check all hover states and interactions

---

## Acceptance Criteria

### Functional Requirements

- [ ] Workspace selector shows current workspace with truncation
- [ ] Workspace selector opens menu on click
- [ ] Menu shows all workspaces with radio indicators
- [ ] Active workspace has filled radio indicator
- [ ] Full workspace names visible in dropdown menu
- [ ] Tooltip shows full workspace name on hover
- [ ] Workspace switching works correctly
- [ ] New diagram button creates new diagram
- [ ] View mode toggle shows opposite of current mode
- [ ] View mode toggle switches between Chat and Code on click
- [ ] When in Chat mode, shows "Code" button
- [ ] When in Code mode, shows "Chat" button
- [ ] Workspace is locked (disabled) when editing existing diagram
- [ ] All existing functionality preserved
- [ ] No console errors or TypeScript errors

### Design Requirements

- [ ] Sidebar is 280px wide
- [ ] Horizontal icon + label layout for all items
- [ ] Proper spacing between sections (16-24px)
- [ ] Section labels are uppercase, small, muted
- [ ] Workspace name truncates with ellipsis
- [ ] Primary gradient button for "New Diagram"
- [ ] Active view mode has filled background
- [ ] Hover states work on all interactive elements
- [ ] Clean, professional appearance
- [ ] Matches design specifications in this document

### Code Quality

- [ ] TypeScript with proper types
- [ ] Reusable components with clear responsibilities
- [ ] Proper prop interfaces documented
- [ ] Follows existing project patterns
- [ ] Uses appropriate Shadcn components
- [ ] Clean, maintainable code structure
- [ ] No duplicate code
- [ ] Consistent naming conventions

---

## Visual Reference

### Workspace Selector Trigger
```
┌────────────────────────────┐
│ 📁  Marketing Campaign... ▼│ ← Hover shows tooltip
└────────────────────────────┘
```

### Workspace Menu (Opened)
```
┌─────────────────────────────────────┐
│ Switch Workspace                    │
├─────────────────────────────────────┤
│ ● 📁  Marketing Campaign Diagrams   │ ← Active (filled circle)
│ ○ 📁  Personal Projects             │
│ ○ 📁  Client Work - Enterprise      │
│ ○ 📁  Design System Documentation   │
└─────────────────────────────────────┘
```

### Full Sidebar Layout (When in Code Mode)
```
┌────────────────────────────┐
│                            │
│  WORKSPACE                 │
│  ┌──────────────────────┐  │
│  │ 📁  Marketing...   ▼ │  │
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ ➕  New Diagram      │  │
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ 💬  Chat             │  │ ← Toggle button (shows opposite mode)
│  └──────────────────────┘  │
│                            │
└────────────────────────────┘
```

### Full Sidebar Layout (When in Chat Mode)
```
┌────────────────────────────┐
│                            │
│  WORKSPACE                 │
│  ┌──────────────────────┐  │
│  │ 📁  Marketing...   ▼ │  │
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ ➕  New Diagram      │  │
│  └──────────────────────┘  │
│                            │
│  ┌──────────────────────┐  │
│  │ 📝  Code             │  │ ← Toggle button (shows opposite mode)
│  └──────────────────────┘  │
│                            │
└────────────────────────────┘
```

---

## Important Notes

1. **Don't Break Existing Functionality**: This is a UI reorganization, not a feature rewrite. All existing behavior must work exactly as before.

2. **Use DropdownMenu, Not Select**: Select component implies form input. DropdownMenu is better for navigation context.

3. **Horizontal Layout is Non-Negotiable**: Always use icon + label side-by-side for professional appearance and better UX.

4. **Truncation Strategy**: Truncate in trigger, show full names in tooltip and dropdown menu.

5. **Follow Existing Patterns**: Look at `src/components/dashboard/sidebar/` for reference on sidebar structure and Shadcn component usage.

6. **TypeScript Types**: Ensure all components have proper TypeScript interfaces and types.

7. **No Mobile Optimization Needed**: Focus on desktop experience (1440px+ screens) for this iteration.

8. **View Mode Toggle Behavior**: The toggle shows only ONE button at a time - the opposite of the current mode. This is different from a radio button group that shows all options. When user clicks the button, it switches to the displayed mode.

---

## Files to Reference

**Current Implementation:**
- `src/components/DiagramChatPage.tsx` - Main component
- `src/components/chat/ChatHeader.tsx` - Current header (to be replaced)
- `src/components/workspace/WorkspaceSelector.tsx` - Current Select-based selector

**Patterns to Follow:**
- `src/components/dashboard/sidebar/DashboardSidebar.tsx` - Sidebar structure
- `src/components/dashboard/sidebar/WorkspacesSection.tsx` - Section patterns
- `src/components/ui/sidebar.tsx` - Shadcn sidebar components (optional)

**Hooks:**
- `src/hooks/useWorkspaceSelector.ts` - Workspace logic (don't modify)
- `src/hooks/useChatInterface.ts` - Chat logic (don't modify)

**Types:**
- `src/types/dashboard.ts` - BasicWorkspace type
- `src/lib/diagram-types.ts` - ViewMode type

---

## Success Criteria Summary

A successful implementation will:
1. ✅ Move all controls to a clean left sidebar
2. ✅ Preserve all existing functionality
3. ✅ Use appropriate Shadcn components (DropdownMenu, Tooltip, Button)
4. ✅ Handle long workspace names gracefully
5. ✅ Look professional and polished
6. ✅ Be easy to maintain and extend
7. ✅ Follow horizontal icon + label layout
8. ✅ Have proper spacing and visual hierarchy
9. ✅ Work without TypeScript or console errors
10. ✅ Match the design specifications exactly
