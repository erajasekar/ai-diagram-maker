# Bottom Properties Panel Implementation Document

**Goal:** Replace the right-side widget panel with a bottom properties panel (similar to eraser.io) that consolidates all node, edge, and markdown editing in one accessible location. This is accomplished with autosave functionality and popover-based UI controls.

---

## Key Updates

### Code Changes (✅ COMPLETED)
- ✅ **DiagramEditToolbar** - Renamed from NodeEditToolbar
- ✅ **Node label removed** - Toolbar displays only icon action buttons  
- ✅ **Positioned at bottom-center** - Already correctly centered

### Documentation Changes (✅ UPDATED)
- ✅ **Font size kept in top toolbar** - Not in bottom panel
- ✅ **No explicit save button** - Everything autosaves after 500ms debounce
- ✅ **DiagramEditToolbar shows for ALL nodes** - Icon actions conditionally enabled
- ✅ **All dropdowns replaced with popovers** - For better UX and space efficiency
- ✅ **Line style popover added** - Visual dash pattern selection
- ✅ **Arrow style popover added** - Connection type selection
- ✅ **Markdown popover added** - Dedicated editing space
- ✅ **Stroke width popover** added** - Preset line thickness options

---

## Table of Contents

1. [Overview](#overview)
2. [Current Implementation Analysis](#current-implementation-analysis)
3. [New Bottom Panel Architecture](#new-bottom-panel-architecture)
4. [Node Property Use Cases](#node-property-use-cases)
5. [Markdown Block Property Use Cases](#markdown-block-property-use-cases)
6. [Edge/Connection Property Use Cases](#edge-connection-property-use-cases)
7. [Font Size Properties](#font-size-properties-global-settings)
8. [Popover Usage Strategy](#popover-usage-strategy)
9. [Component Reusability](#component-reusability)
10. [Files Status Analysis](#files-status-analysis)
11. [Implementation Phases](#implementation-phases)

---

## 1. Overview

### Current State
- **Right-side panel** (`D2WidgetPanel`) at `absolute right-0 top-0 h-full w-80`
- Displays properties for selected nodes, edges, markdown blocks
- Includes nested children editors for parent nodes
- Font size editor accessible separately
- **DiagramEditToolbar** (`DiagramEditToolbar.tsx`) - ✅ **ALREADY IMPLEMENTED**
  - Draggable floating toolbar at bottom-center for icon operations
  - Handles Add/Change/Delete icon actions with integrated IconPickerModal
  - Appears only in code mode when node selected
  - Node label removed for cleaner UI
  - Uses constants from `node-toolbar-constants.ts` and types from `canvas/types.ts`

### Target State
- **Bottom panel** positioned at `absolute bottom-0 left-0 right-0 h-auto`
- Single-row horizontal layout showing only selected element's properties
- **No nested children display** (simpler, focused on selected element only)
- **Autosave** - All changes saved automatically after 500ms debounce, no explicit save button
- **Popover-based UI** - All dropdowns replaced with popovers for better UX and space efficiency
- **Coordinates with DiagramEditToolbar** - Both visible simultaneously:
  - DiagramEditToolbar: Floating at bottom-center for icon operations (no label)
  - Bottom Panel: Fixed at bottom edge for all other properties
- **Font size controls** - Kept in top toolbar (not in bottom panel)
- Match eraser.io's clean, accessible bottom toolbar UX

---

## 2. Current Implementation Analysis

### Existing Components

#### D2WidgetPanel.tsx
**Location:** `src/components/editor/D2WidgetPanel.tsx`
**Purpose:** Main panel controller
**Current Features:**
- Parses selected element using `useD2ElementParser`
- Routes to appropriate editor (Node/Edge/Field/Markdown/Layer)
- Handles save/cancel actions
- Font size mode toggle
- **Status:** **REFACTOR NEEDED** - Convert to bottom panel layout with autosave

#### Panel Components
1. **D2WidgetPanelHeader** - Title, close button, save/cancel
2. **D2WidgetPanelContent** - Routes to editors
3. **D2WidgetPanelFooter** - Action buttons

**Status:** **CONSOLIDATE** into single bottom bar component with autosave (no save/cancel buttons)

#### Editors
1. **NodeEditor.tsx** - Shape, label, fill, stroke, stroke-width
2. **EdgeEditor.tsx** - Source, target, label, connection type, styles
3. **FieldEditor.tsx** - For structured diagrams (class, ERD)
4. **MarkdownEditor.tsx** - Markdown block editing
5. **LayerNodeEditor.tsx** - Layer nodes with accordion for nested children
6. **MultiLayeredNodeEditor.tsx** - ERD/sql_table nodes
7. **FontSizeEditor.tsx** - Global font size settings (kept in top toolbar)

**Status:** **REUSE LOGIC** but simplify UI for horizontal bottom layout with popovers

### Helper Components
- **FormFields.tsx** - `ColorPickerField`, `SimpleInputField`, `FormField`, `SelectField`
- **IconShapeHint.tsx** - Contextual hint for icon enhancement
- **ShapeSelectItem.tsx** - Shape dropdown items (convert to popover)
- **ColorPicker.tsx** - Color input component

**Status:** **REUSE** all helper components, convert dropdowns to popovers

### Utility Functions
From `src/lib/services/`:
- `extractNodeInfo(d2Code, nodeId)` - Extract label, shape
- `nodeHasIcon(d2Code, nodeId)` - Check if node has icon
- `hasChildren(d2Code, nodeId)` - Check if node is parent/container
- `analyzeNodeContext(d2Code, nodeId)` - Full node analysis
- `extractNodeIcon(d2Code, nodeId)` - Get current icon URL

**Status:** **REUSE ALL** - These are critical for property extraction

---

## 3. New Bottom Panel Architecture

### Component Structure

```
BottomPropertiesPanel (NEW)
├── NodePropertiesBar (NEW) - Horizontal layout for node properties
│   ├── LabelInput - Inline text input (autosave)
│   ├── ShapeSelectPopover (NEW) - Popover for shape selection
│   ├── BackgroundColorPicker - Background/fill color  
│   ├── StrokeColorPicker - Stroke color
│   └── StrokeWidthPopover (NEW) - Popover for line thickness presets
│   ❌ NO IconActions - Handled by DiagramEditToolbar (existing)
├── EdgePropertiesBar (NEW) - Horizontal layout for edge properties
│   ├── LabelInput - Inline text input (autosave)
│   ├── ArrowStylePopover (NEW) - Popover for connection type (→, ←, ↔, —)
│   ├── LineStylePopover (NEW) - Popover for line style (solid, dashed, dotted)
│   ├── StrokeColorPicker - Line color
│   └── StrokeWidthPopover (NEW) - Popover for line thickness
├── MarkdownPropertiesBar (NEW) - Horizontal layout for markdown blocks
│   ├── MarkdownEditPopover (NEW) - Popover for editing markdown content
│   ├── FillColorPicker - Background/fill color
│   ├── StrokeColorPicker - Border/stroke color
│   └── FontControls (conditional) - Font size & text color when empty
└── EmptyState - "Select an element to edit its properties"

❌ REMOVED: FontSizeBar - Font size controls kept in top toolbar
❌ REMOVED: SaveButton - Autosave functionality (no explicit save needed)
```

### Layout Specifications

#### Container
```tsx
className="fixed bottom-0 left-0 right-0 bg-background border-t border-border shadow-lg z-30"
```

**Height:** Auto-adjusting based on content (max 120px)
**Position:** Fixed bottom, full width
**Z-index:** 30 (above canvas, below modals/popovers)  
**Coordination:** Works alongside DiagramEditToolbar (z-index: 40) which floats at bottom-center

#### Dual Panel Coordination

**When both panels are visible:**
```
┌─────────────────────────────────────────────────────────────┐
│                     Canvas Area                              │
│                                                              │
│              ┌──────────────────────────┐                   │
│              │ ⠿ │ 🔄 │ 🗑              │  ← DiagramEditToolbar │
│              └──────────────────────────┘  (floating, z:40)  │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│ Label: [___] │ Shape: [▾] │ Fill: [🎨] │ Stroke: [🎨] │... │ ← BottomPropertiesPanel
└──────────────────────────────────────────────────────────────┘ (fixed, z:30)
```

**Visibility Rules:**
- **DiagramEditToolbar**: Shows for ALL nodes (removed hasChildren restriction)
  - All nodes: Show toolbar with drag handle and space for properties
  - Icon operations: Only enabled for leaf nodes (nodes without children)
  - Parent nodes: Toolbar visible but icon buttons disabled/hidden
- **BottomPropertiesPanel**: Shows for ANY selected element (nodes, edges, markdown)
- **Both**: Can be visible simultaneously - DiagramEditToolbar above, BottomPropertiesPanel at bottom edge
- **Neither**: Both hidden when nothing selected or in font-size mode (top toolbar)

#### Content Layout
```tsx
className="flex items-center gap-4 px-6 py-3 overflow-x-auto"
```

**Horizontal scroll:** If properties overflow viewport width
**Gap:** 1rem between property groups
**Padding:** 1.5rem horizontal, 0.75rem vertical

### Autosave Implementation

**Strategy:** All property changes are automatically saved without explicit save button

**Implementation Logic:**
```typescript
// Debounced autosave - saves after 500ms of no changes
import { useDebouncedCallback } from 'use-debounce';

const debouncedSave = useDebouncedCallback(
  (element: D2Element) => {
    const updatedCode = generateUpdatedD2Code(d2Code, element);
    onCodeUpdate(updatedCode);
  },
  500 // 500ms delay
);

// Auto-save on property change
const handlePropertyChange = (updates: Partial<D2Element>) => {
  const updated = { ...element, ...updates };
  setElement(updated);
  debouncedSave(updated); // Auto-save after 500ms
};
```

**Benefits:**
- **No manual saves** - Users don't need to click a save button
- **Reduced cognitive load** - Focus on editing, not on saving
- **Debounced** - Multiple rapid changes result in single save
- **Real-time updates** - Diagram updates as you type (after debounce)
- **More horizontal space** - No save button taking up space

---

## 4. Node Property Use Cases

### Use Case Matrix (UPDATED)

| Node Type | Has Icon | Has Children | DiagramEditToolbar Shown? | Icon Actions Enabled? | Properties Available |
|-----------|----------|--------------|--------------------------|---------------------|---------------------|
| **Leaf Node** | ✅ Yes | ❌ No | ✅ **YES** | ✅ Change/Delete | Label, Shape, Fill, Stroke, Width |
| **Leaf Node** | ❌ No | ❌ No | ✅ **YES** | ✅ Add Icon | Label, Shape, Fill, Stroke, Width |
| **Parent/Container** | ❌ No | ✅ Yes | ✅ **YES** | ❌ Disabled | Label, Fill, Stroke, Width |
| **Class Node** | ❌ No | ✅ Yes | ✅ **YES** | ❌ Disabled | Label, Heading Color, Body Color, Width |
| **ERD Table** | ❌ No | ✅ Yes | ✅ **YES** | ❌ Disabled | Label, Heading Color, Row Color, Width |

**Updated Key Rules:**
- ✅ **DiagramEditToolbar shows for ALL nodes** (parent and leaf nodes)
- 🔒 **Icon actions are conditionally enabled**:
  - ✅ Enabled for leaf nodes (nodes without children)
  - ❌ Disabled/hidden for parent/container nodes with children
- 🎨 **All nodes can edit**: Label, background color, stroke color, stroke width
- 🔄 **BottomPropertiesPanel**: Shows all property poppers for comprehensive editing

### Popover Components for Node Properties

#### 1. Shape Select Popover
**Replaces:** Dropdown
**Why:** 20+ shapes need visual icons, limited horizontal space

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" size="sm" className="h-8 w-32">
      <ShapeIcon shape={currentShape} className="mr-2 h-4 w-4" />
      {currentShape}
      <ChevronDown className="ml-auto h-4 w-4" />
    </Button>
  </PopoverTrigger>
  <PopoverContent side="top" align="start" className="w-64 p-2">
    <div className="grid grid-cols-3 gap-2">
      {D2_SHAPES.map(shape => (
        <Button
          key={shape}
          variant={shape === currentShape ? "secondary" : "ghost"}
          className="flex flex-col items-center gap-1 h-auto py-2"
          onClick={() => {
            onShapeChange(shape);
            // Autosave triggered after 500ms
          }}
        >
          <ShapeIcon shape={shape} className="h-6 w-6" />
          <span className="text-xs">{shape}</span>
        </Button>
      ))}
    </div>
  </PopoverContent>
</Popover>
```

#### 2. Stroke Width Popover
**Replaces:** Number input
**Why:** Visual preview of line thickness, common presets

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" size="sm" className="h-8 w-24">
      Width: {strokeWidth}
      <ChevronDown className="ml-auto h-4 w-4" />
    </Button>
  </PopoverTrigger>
  <PopoverContent side="top" align="start" className="w-48 p-2">
    <div className="space-y-2">
      {/* Preset options with visual preview */}
      {[
        { label: "Thin", value: 1, preview: "h-px" },
        { label: "Medium", value: 2, preview: "h-0.5" },
        { label: "Thick", value: 3, preview: "h-1" },
        { label: "Extra Thick", value: 4, preview: "h-1.5" },
      ].map(preset => (
        <Button
          key={preset.value}
          variant={strokeWidth === preset.value ? "secondary" : "ghost"}
          className="w-full justify-start gap-2"
          onClick={() => onStrokeWidthChange(preset.value)}
        >
          <div className={`w-12 bg-foreground ${preset.preview}`} />
          <span>{preset.label}</span>
        </Button>
      ))}
      
      {/* Custom input */}
      <Separator />
      <div className="flex items-center gap-2 pt-2">
        <Label className="text-xs">Custom:</Label>
        <Input
          type="number"
          value={strokeWidth}
          onChange={(e) => onStrokeWidthChange(Number(e.target.value))}
          className="h-7 w-16 text-sm"
          min={0}
        />
      </div>
    </div>
  </PopoverContent>
</Popover>
```

**Bottom Panel Display (with Popovers):**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Label: [User] │ Shape: [▾] │ Fill: [🎨] │ Stroke: [🎨] │ Width: [▾] │
└──────────────────────────────────────────────────────────────────────────┘
```

**DiagramEditToolbar Display** (without node label):
```
┌────────────────────────────┐
│ [⠿] [🔄] [🗑️]             │
└────────────────────────────┘
```

---

## 5. Markdown Block Property Use Cases

### Markdown Edit Popover (NEW)

**Replaces:** Inline textarea
**Why:** Markdown content can be large, needs dedicated editing space

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" size="sm" className="h-8">
      <FileText className="mr-2 h-4 w-4" />
      Edit Markdown
      <ChevronDown className="ml-auto h-4 w-4" />
    </Button>
  </PopoverTrigger>
  <PopoverContent side="top" align="start" className="w-96 p-4">
    <div className="space-y-2">
      <Label className="text-sm font-semibold">Markdown Content</Label>
      <Textarea
        value={content}
        onChange={(e) => {
          updateMarkdown({ content: e.target.value });
          // Autosave triggered after 500ms
        }}
        placeholder="Enter markdown content..."
        className="min-h-[200px] text-sm font-mono resize-none"
      />
      <div className="text-xs text-muted-foreground">
        Supports standard markdown syntax
      </div>
    </div>
  </PopoverContent>
</Popover>
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Markdown: [Edit ▾] │ Fill: [🎨] │ Stroke: [🎨] │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Edge/Connection Property Use Cases

### Edge Popover Components (NEW)

#### 1. Line Style Popover
**Replaces:** Number input for stroke-dash
**Why:** Visual preview of dash patterns needed

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" size="sm" className="h-8 w-28">
      <Minus className="mr-2 h-4 w-4" />
      Line Style
      <ChevronDown className="ml-auto h-4 w-4" />
    </Button>
  </PopoverTrigger>
  <PopoverContent side="top" align="start" className="w-56 p-2">
    <div className="space-y-2">
      {[
        { label: "Solid", dash: 0, preview: "border-b-2" },
        { label: "Dashed", dash: 3, preview: "border-b-2 border-dashed" },
        { label: "Dotted", dash: 1, preview: "border-b-2 border-dotted" },
        { label: "Long Dash", dash: 5, preview: "border-b-2 border-dashed" },
      ].map(style => (
        <Button
          key={style.dash}
          variant={strokeDash === style.dash ? "secondary" : "ghost"}
          className="w-full justify-start gap-2"
          onClick={() => onLineStyleChange(style.dash)}
        >
          <div className={`w-16 ${style.preview} border-foreground`} />
          <span>{style.label}</span>
        </Button>
      ))}
      
      {/* Custom dash value */}
      <Separator />
      <div className="flex items-center gap-2 pt-2">
        <Label className="text-xs">Custom:</Label>
        <Input
          type="number"
          value={strokeDash}
          onChange={(e) => onLineStyleChange(Number(e.target.value))}
          className="h-7 w-16 text-sm"
          min={0}
        />
      </div>
    </div>
  </PopoverContent>
</Popover>
```

#### 2. Arrow Style Popover
**Replaces:** Dropdown for connection type
**Why:** 4 connection types with visual arrows

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" size="sm" className="h-8 w-32">
      <ArrowRight className="mr-2 h-4 w-4" />
      Arrow Type
      <ChevronDown className="ml-auto h-4 w-4" />
    </Button>
  </PopoverTrigger>
  <PopoverContent side="top" align="start" className="w-64 p-2">
    <div className="grid grid-cols-2 gap-2">
      {[
        { label: "Forward", value: "->", icon: ArrowRight },
        { label: "Backward", value: "<-", icon: ArrowLeft },
        { label: "Bidirectional", value: "<->", icon: ArrowLeftRight },
        { label: "Undirected", value: "--", icon: Minus },
      ].map(arrow => (
        <Button
          key={arrow.value}
          variant={connectionType === arrow.value ? "secondary" : "ghost"}
          className="flex flex-col items-center gap-1 h-auto py-3"
          onClick={() => onConnectionTypeChange(arrow.value)}
        >
          <arrow.icon className="h-6 w-6" />
          <span className="text-xs">{arrow.label}</span>
          <span className="text-xs text-muted-foreground font-mono">{arrow.value}</span>
        </Button>
      ))}
    </div>
  </PopoverContent>
</Popover>
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ Label: [HTTPS Request] │ Type: [▾] │ Line: [▾] │ Stroke: [🎨] │ Width: [▾] │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Font Size Properties (Global Settings)

### ⚠️ IMPORTANT: Font Size Location

**Font size controls are KEPT IN TOP TOOLBAR, not in bottom panel.**

**Rationale:**
- Font size is a global setting affecting entire diagram
- Bottom panel is for element-specific properties
- Keeps bottom panel focused and uncluttered
- Top toolbar button: "Font Size" opens existing FontSizeEditor

**Implementation:**
- **Top Toolbar Button**: "Font Size" (existing)
- **Opens**: Existing `FontSizeEditor.tsx` component (no changes needed)
- **Not included in**: `BottomPropertiesPanel`

**Font Size Settings:**
1. **Node/Shape Font Size** - Global font size for all node labels
2. **Connection Font Sizes** - 4 connection types (→, ←, ↔, —)

**Status:** ✅ **KEEP IN TOP TOOLBAR** - No implementation needed for bottom panel

---

## 8. Popover Usage Strategy

### Complete Popover List

#### ✅ **ALREADY IMPLEMENTED**

1. **Icon Picker** (DiagramEditToolbar) - ✅ **COMPLETE**
   - Component: `DiagramEditToolbar.tsx`
   - Handles: Add/Change/Delete icon operations
   - Position: Floating at bottom-center
   - Size: `w-[400px] h-[450px]`

#### 🔄 **REQUIRED NEW POPOVERS** (Bottom Panel)

1. **ShapeSelectPopover** - Shape selector with grid layout
2. **StrokeWidthPopover** - Line thickness presets + custom
3. **LineStylePopover** - Dash patterns (solid, dashed, dotted, etc.)
4. **ArrowStylePopover** - Connection types (→, ←, ↔, —)
5. **MarkdownEditPopover** - Markdown content editor

#### ❌ **NO Popover Needed**

1. **Label Input** - Inline text field (autosave on change)
2. **Color Pickers** - Inline color inputs (native color picker)

### Global Popover Configuration

```tsx
// All popovers use consistent positioning
<PopoverContent
  side="top"           // Always above bottom panel
  align="start"        // Left-align by default
  sideOffset={8}       // 8px gap from trigger
  className="p-2"      // Consistent padding
/>
```

---

## 9. Component Reusability

### Updated Utility Functions

```typescript
// src/lib/utils/bottom-panel-utils.ts

/**
 * Get icon action state for DiagramEditToolbar
 * All nodes show toolbar, but icon actions are conditional
 */
export function getIconActionState(
  d2Code: string,
  nodeId: string
): { showToolbar: boolean; iconActionsEnabled: boolean; hasIcon: boolean } {
  const hasIcon = nodeHasIcon(d2Code, nodeId);
  const isParent = hasChildren(d2Code, nodeId);
  
  return {
    showToolbar: true, // Always show toolbar for nodes
    iconActionsEnabled: !isParent, // Enable only for leaf nodes
    hasIcon
  };
}

/**
 * Get contextual labels for fill/stroke
 */
export function getStyleLabels(
  nodeShape?: string
): { fillLabel: string; strokeLabel: string } {
  if (nodeShape === 'class') {
    return { fillLabel: 'Heading Color', strokeLabel: 'Body Color' };
  }
  if (nodeShape === 'sql_table') {
    return { fillLabel: 'Heading Color', strokeLabel: 'Row Color' };
  }
  return { fillLabel: 'Fill', strokeLabel: 'Stroke' };
}
```

---

## 10. Files Status Analysis

### Files to CREATE

```
src/components/properties-panel/
├── BottomPropertiesPanel.tsx           # Main container with autosave
├── NodePropertiesBar.tsx                # Node properties (no icon actions)
├── EdgePropertiesBar.tsx                # Edge properties
├── MarkdownPropertiesBar.tsx            # Markdown properties
└── popovers/
    ├── ShapeSelectPopover.tsx           # Shape grid selector
    ├── StrokeWidthPopover.tsx           # Width presets + custom
    ├── LineStylePopover.tsx             # Dash patterns (NEW)
    ├── ArrowStylePopover.tsx            # Connection types (NEW)
    └── MarkdownEditPopover.tsx          # Markdown editor (NEW)
```

### Files to REMOVE

- `D2WidgetPanelHeader.tsx` - No save/cancel buttons needed
- `D2WidgetPanelFooter.tsx` - Autosave eliminates need
- `LayerNodeEditor.tsx` - No nested children in bottom panel
- `MultiLayeredNodeEditor.tsx` - No nested children
- `NestedChildEditor.tsx` - No nested editing
- `ShapeSelectItem.tsx` - Replaced by ShapeSelectPopover

---

## 11. Implementation Phases

### Phase 1: Foundation with Autosave (Week 1)

**Tasks:**
1. Create `BottomPropertiesPanel.tsx` with debounced autosave
2. Create `NodePropertiesBar.tsx` with inline controls
3. Update `DiagramChatPage.tsx` visibility rules
4. Implement autosave debouncing (500ms)

**Success Criteria:**
- ✅ Bottom panel appears for selected nodes
- ✅ Label autosaves after 500ms
- ✅ DiagramEditToolbar shows for all nodes
- ✅ Icon actions disabled for parent nodes

### Phase 2: Popover Controls (Week 2)

**Tasks:**
1. Create `ShapeSelectPopover.tsx`
2. Create `StrokeWidthPopover.tsx`
3. Integrate popovers into NodePropertiesBar
4. Test autosave with popover changes

**Success Criteria:**
- ✅ Shape popover shows grid of shapes
- ✅ Width popover shows presets
- ✅ Popovers autosave on selection

### Phase 3: Edge & Markdown Popovers (Week 3)

**Tasks:**
1. Create `EdgePropertiesBar.tsx`
2. Create `LineStylePopover.tsx`
3. Create `ArrowStylePopover.tsx`
4. Create `MarkdownPropertiesBar.tsx`
5. Create `MarkdownEditPopover.tsx`

**Success Criteria:**
- ✅ All edge popovers functional
- ✅ Markdown popover provides editing space
- ✅ All autosave correctly

### Phase 4: Polish & Testing (Week 4)

**Tasks:**
1. Polish popover animations
2. Add keyboard navigation
3. Remove old files
4. Comprehensive testing

**Success Criteria:**
- ✅ All popovers polished
- ✅ Autosave reliable
- ✅ No console errors
- ✅ Old code removed

---

## Conclusion

This implementation provides:

✅ **DiagramEditToolbar** - Renamed, node label removed, shows for all nodes  
✅ **Autosave** - 500ms debounce, no save button  
✅ **Popover-based UI** - 5 new popovers replace dropdowns  
✅ **Font size in top** - Kept in top toolbar  
✅ **Simplified UX** - Bottom panel matches eraser.io  
✅ **Updated visibility** - Toolbar shows for all nodes, icon actions conditional

**Total Estimated Timeline:** 4 weeks  
**Net Code Reduction:** ~40% with autosave & popovers
