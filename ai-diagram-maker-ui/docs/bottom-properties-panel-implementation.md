# Bottom Properties Panel Implementation Document

**Goal:** Replace the right-side widget panel with a bottom properties panel (similar to eraser.io) that consolidates all node, edge, and font editing in one accessible location.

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
- **NodeEditToolbar** (`NodeEditToolbar.tsx`) - ✅ **ALREADY IMPLEMENTED**
  - Draggable floating toolbar at bottom-center for icon operations
  - Handles Add/Change/Delete icon actions with integrated IconPickerModal
  - Appears only in code mode when node selected
  - Uses constants from `node-toolbar-constants.ts` and types from `canvas/types.ts`

### Target State
- **Bottom panel** positioned at `absolute bottom-0 left-0 right-0 h-auto`
- Single-row horizontal layout showing only selected element's properties
- **No nested children display** (simpler, focused on selected element only)
- **Coordinates with NodeEditToolbar** - Both visible simultaneously:
  - NodeEditToolbar: Floating at bottom-center for icon operations
  - Bottom Panel: Fixed at bottom edge for all other properties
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
- **Status:** **REFACTOR NEEDED** - Convert to bottom panel layout

#### Panel Components
1. **D2WidgetPanelHeader** - Title, close button, save/cancel
2. **D2WidgetPanelContent** - Routes to editors
3. **D2WidgetPanelFooter** - Action buttons

**Status:** **CONSOLIDATE** into single bottom bar component

#### Editors
1. **NodeEditor.tsx** - Shape, label, fill, stroke, stroke-width
2. **EdgeEditor.tsx** - Source, target, label, connection type, styles
3. **FieldEditor.tsx** - For structured diagrams (class, ERD)
4. **MarkdownEditor.tsx** - Markdown block editing
5. **LayerNodeEditor.tsx** - Layer nodes with accordion for nested children
6. **MultiLayeredNodeEditor.tsx** - ERD/sql_table nodes
7. **FontSizeEditor.tsx** - Global font size settings

**Status:** **REUSE LOGIC** but simplify UI for horizontal bottom layout

### Helper Components
- **FormFields.tsx** - `ColorPickerField`, `SimpleInputField`, `FormField`, `SelectField`
- **IconShapeHint.tsx** - Contextual hint for icon enhancement
- **ShapeSelectItem.tsx** - Shape dropdown items
- **ColorPicker.tsx** - Color input component

**Status:** **REUSE** all helper components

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
│   ├── LabelInput - Inline text input
│   ├── ShapeSelect - Compact dropdown with Popover
│   └── StyleControls - Inline color pickers & stroke width
│   ❌ NO IconActions - Handled by NodeEditToolbar (existing)
├── EdgePropertiesBar (NEW) - Horizontal layout for edge properties
│   ├── ConnectionTypeSelect - Compact dropdown
│   ├── LabelInput - Inline text input
│   └── StyleControls - Stroke color, stroke width, stroke dash
├── MarkdownPropertiesBar (NEW) - Horizontal layout for markdown blocks
│   ├── ContentTextarea - Markdown content input
│   ├── FillColorPicker - Background/fill color
│   ├── StrokeColorPicker - Border/stroke color
│   └── FontControls (conditional) - Font size & text color when empty
├── FontSizeBar (ADAPT) - Horizontal layout for global font controls
│   ├── ShapeFontSize - Global node font size
│   └── ConnectionFontSizes - 4 connection type font sizes (→, ←, ↔, —)
├── SaveButton (NEW) - Right-aligned save button (conditional visibility)
│   ├── Visible only when hasChanges=true
│   ├── Hidden when no changes detected
│   └── Triggers save handler on click
└── EmptyState - "Select an element to edit its properties"
```

### Layout Specifications

#### Container
```tsx
className="fixed bottom-0 left-0 right-0 bg-background border-t border-border shadow-lg z-30"
```

**Height:** Auto-adjusting based on content (max 120px)
**Position:** Fixed bottom, full width
**Z-index:** 30 (above canvas, below modals/popovers)  
**Coordination:** Works alongside NodeEditToolbar (z-index: 40) which floats at bottom-center

#### Dual Panel Coordination

**When both panels are visible:**
```
┌─────────────────────────────────────────────────────────────┐
│                     Canvas Area                              │
│                                                              │
│              ┌──────────────────────────┐                   │
│              │ ⠿ │ ● node │ ─ │ 🔄 │ 🗑 │  ← NodeEditToolbar │
│              └──────────────────────────┘  (floating, z:40)  │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│ Label: [___] │ Shape: [▾] │ Fill: [🎨] │ Stroke: [🎨] │... │ ← BottomPropertiesPanel
└──────────────────────────────────────────────────────────────┘ (fixed, z:30)
```

**Visibility Rules:**
- **NodeEditToolbar**: Shows for nodes when `!hasChildren || hasIcon` (icon operations only)
- **BottomPropertiesPanel**: Shows for ANY selected element (nodes, edges, markdown)
- **Both**: Can be visible simultaneously - NodeEditToolbar above, BottomPropertiesPanel at bottom edge
- **Neither**: Both hidden when nothing selected or in font-size mode

#### Content Layout
```tsx
className="flex items-center gap-4 px-6 py-3 overflow-x-auto"
```

**Horizontal scroll:** If properties overflow viewport width
**Gap:** 1rem between property groups
**Padding:** 1.5rem horizontal, 0.75rem vertical

### Save Button Implementation

**Strategy:** Right-aligned save button with conditional visibility (Option A)

**Visibility Logic:**
- **Show:** When `hasChanges=true` (any property modified)
- **Hide:** When `hasChanges=false` (no changes or after save)

**Layout Position:**
```tsx
<div className="flex items-center gap-4 px-6 py-3">
  {/* Property inputs (scrollable) */}
  <div className="flex items-center gap-4 flex-1 overflow-x-auto">
    {/* NodePropertiesBar | EdgePropertiesBar | MarkdownPropertiesBar */}
  </div>
  
  {/* Save button (fixed right, conditional) */}
  {hasChanges && (
    <div className="flex-shrink-0 ml-auto">
      <Button 
        size="sm" 
        onClick={handleSave}
        variant="default"
      >
        Save
      </Button>
    </div>
  )}
</div>
```

**Benefits:**
- Preserves explicit save workflow (user control)
- Clear visual feedback when changes pending
- Saves horizontal space when no changes
- Works for property editing AND font-size mode
- Keyboard shortcut support: `Cmd/Ctrl+S`

**State Management:**
```typescript
const [hasChanges, setHasChanges] = useState(false);

// Track changes in any property bar
const handlePropertyChange = (updates: Partial<D2Element>) => {
  setModifiedElement({ ...modifiedElement, ...updates });
  setHasChanges(true);
};

// Reset after save
const handleSave = () => {
  if (!modifiedElement) return;
  const updatedCode = generateUpdatedD2Code(/*...*/);
  onCodeUpdate(updatedCode);
  setHasChanges(false); // Hide button
};
```

---

## 4. Node Property Use Cases

### Use Case Matrix

| Node Type | Has Icon | Has Children | Properties Shown | Actions Available |
|-----------|----------|--------------|-----------------|-------------------|
| **Leaf Node** | ✅ Yes | ❌ No | Label, Shape, Fill, Stroke, Stroke-Width | Change Icon, Delete Icon |
| **Leaf Node** | ❌ No | ❌ No | Label, Shape, Fill, Stroke, Stroke-Width | Add Icon |
| **Parent/Container** | ❌ No | ✅ Yes | Label, Fill, Stroke, Stroke-Width | _(No icon actions for parents with children)_ |
| **Sequence Node** | N/A | ❌ No | Label, Fill, Stroke, Stroke-Width (Shape locked) | Add Icon |
| **ERD Table** | ❌ No | ✅ Yes (fields) | Label, Heading Color, Row Color, Stroke-Width | _(No icon actions)_ |
| **Class Node** | ❌ No | ✅ Yes (methods) | Label, Heading Color, Body Color, Stroke-Width | _(No icon actions)_ |

**Note:** Parent/container nodes with children cannot have icons added (icon controls are disabled for nodes with children).

### Contextual Property Labels by Diagram Type

Different diagram types show different labels for the same underlying properties:

| Diagram Type | Fill Property Label | Stroke Property Label | Notes |
|--------------|--------------------|-----------------------|-------|
| **Standard Node** | Fill | Stroke | Default for regular shapes |
| **Class Diagram** | Heading Color | Body Color | For `shape: class` nodes |
| **ERD Diagram** | Heading Color | Row Color | For `shape: sql_table` nodes |
| **Sequence Diagram** | Fill | Stroke | Standard labels |
| **Layer Diagram** | Fill | Stroke | Standard labels |

**Implementation:** Use `getStyleLabels(nodeShape)` utility to determine contextual labels dynamically.

### Property Extraction Logic

#### **NodeEditToolbar Visibility Summary**

The NodeEditToolbar is a **separate floating component** that handles ONLY icon operations. Here's when it appears:

| Element Type | Has Children | Has Icon | NodeEditToolbar Shown? | Reason |
|--------------|-------------|----------|----------------------|---------|
| **Leaf Node** | ❌ No | ✅ Yes | ✅ **YES** | Change/Delete icon actions available |
| **Leaf Node** | ❌ No | ❌ No | ✅ **YES** | Add icon action available |
| **Parent Node** | ✅ Yes | ❌ No | ❌ **NO** | Parent/container nodes cannot have icons |
| **Class Node** | ✅ Yes (methods) | ❌ No | ❌ **NO** | Has children (methods/fields) |
| **ERD Table** | ✅ Yes (fields) | ❌ No | ❌ **NO** | Has children (table fields) |
| **Markdown Block** | N/A | N/A | ❌ **NO** | Not a node element |
| **Edge/Connection** | N/A | N/A | ❌ **NO** | Not a node element |

**Key Rules:**
- ✅ NodeEditToolbar appears for **leaf nodes only** (nodes without children)
- ❌ NodeEditToolbar is **hidden for parent/container nodes** with children
- ❌ NodeEditToolbar is **only for nodes** - not for markdown blocks or edges
- 🔄 BottomPropertiesPanel handles **all other properties** (label, shape, colors, etc.)

#### **4.1 Leaf Node with Icon**

```typescript
// Example D2 Code
user: User {
  shape: image
  icon: "http://localhost:3001/icons/essentials/admin-user.svg"
  style.fill: "#E3F2FD"
  style.stroke: "#666666"
  style.stroke-width: 2
}
```

**Extraction:**
```typescript
const nodeInfo = extractNodeInfo(d2Code, 'user');
// { label: 'User', shape: 'image' }

const hasIcon = nodeHasIcon(d2Code, 'user');
// true

const iconUrl = extractNodeIcon(d2Code, 'user');
// "http://localhost:3001/icons/essentials/admin-user.svg"

const hasChildren = hasChildren(d2Code, 'user');
// false

// Style extraction (from parser)
const style = {
  fill: '#E3F2FD',
  stroke: '#666666',
  'stroke-width': 2
};
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Label: [User            ] │ Shape: [🖼️ image ▾] │ Fill: [🎨] │ Stroke: [🎨] │ Width: [2] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar Display** (floating at bottom-center, separate from panel):
```
┌──────────────────────────────────────────────────────────────────┐
│ [⠿] │ ● user │ — │ [🔄 Change Icon] [🗑️ Delete Icon] │
└──────────────────────────────────────────────────────────────────┘
```

#### **4.2 Leaf Node without Icon**

```typescript
// Example D2 Code
alb: Application Load Balancer {
  shape: hexagon
  style.fill: "#F3E5F5"
  style.stroke: "#666666"
}
```

**Extraction:**
```typescript
const nodeInfo = extractNodeInfo(d2Code, 'alb');
// { label: 'Application Load Balancer', shape: 'hexagon' }

const hasIcon = nodeHasIcon(d2Code, 'alb');
// false

const hasChildren = hasChildren(d2Code, 'alb');
// false
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Label: [Application Load Balancer] │ Shape: [⬡ hexagon ▾] │ Fill: [🎨] │ Stroke: [🎨] │ Width: [1] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar Display** (floating at bottom-center, separate from panel):
```
┌────────────────────────────────────────────┐
│ [⠿] │ ● alb │ — │ [➕ Add Icon] │
└────────────────────────────────────────────┘
```

#### **4.3 Parent/Container Node**

```typescript
// Example D2 Code
aws_cloud: AWS Cloud {
  style.fill: "#FFF3E0"
  style.stroke: "#FF9900"
  style.stroke-width: 2
  
  # Nested children
  cloudfront: Amazon CloudFront { ... }
  vpc: VPC { ... }
}
```

**Extraction:**
```typescript
const nodeInfo = extractNodeInfo(d2Code, 'aws_cloud');
// { label: 'AWS Cloud', shape: undefined }

const hasChildren = hasChildren(d2Code, 'aws_cloud');
// true (cloudfront, vpc are children)

const hasIcon = nodeHasIcon(d2Code, 'aws_cloud');
// false

// ⚠️ DO NOT extract nested children properties
// Only extract aws_cloud's own properties
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Label: [AWS Cloud] │ Fill: [🎨] │ Stroke: [🎨] │ Width: [2] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar:** ❌ **NOT SHOWN** - Parent nodes with children cannot have icons (NodeEditToolbar is hidden)

**Note:** **No nested children** are shown in bottom panel (major simplification from right panel)

**Important:** Parent nodes with children **cannot have icons**. NodeEditToolbar does not appear for container nodes.

#### **4.4 Class Diagram Node (Special Properties)**

```typescript
// Example D2 Code
Post: {
  shape: class
  style.fill: "#000000"      // Heading Color
  style.stroke: "#FFFFFF"    // Body Color
  style.stroke-width: 1
  +postId: string
  +caption: string
  +create(): bool
  +edit(): bool
}
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Label: [Post] │ Heading Color: [🎨] │ Body Color: [🎨] │ Width: [1] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar:** ❌ **NOT SHOWN** - Class nodes have children (methods/fields), so they are parent/container nodes that cannot have icons

**Note:** Class diagrams use "Heading Color" (fill) and "Body Color" (stroke) instead of generic Fill/Stroke labels.

#### **4.5 ERD Table Node (Special Properties)**

```typescript
// Example D2 Code
posts: {
  shape: sql_table
  style.fill: "#0A0F25"      // Heading Color
  style.stroke: "#f8a5e6"    // Row Color
  style.stroke-width: 1
  id: int {constraint: primary_key}
  title: varchar(200)
  content: text
}
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Label: [posts] │ Heading Color: [🎨] │ Row Color: [🎨] │ Width: [1] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar:** ❌ **NOT SHOWN** - ERD table nodes have children (fields), so they are parent/container nodes that cannot have icons

**Note:** ERD diagrams use "Heading Color" (fill) and "Row Color" (stroke) instead of generic Fill/Stroke labels.

### Property Components

#### Label Input
```tsx
<Input
  value={label}
  onChange={(e) => updateNodeLabel(e.target.value)}
  className="h-8 text-sm w-48"
  placeholder="Node label"
/>
```

#### Shape Selector (Popover)
**Why Popover?** 
- Long list of shapes (20+ options: rectangle, circle, hexagon, cylinder, etc.)
- Need visual icons for each shape
- Limited horizontal space in bottom bar

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" size="sm">
      <ShapeIcon shape={currentShape} /> {currentShape}
    </Button>
  </PopoverTrigger>
  <PopoverContent side="top" className="w-64">
    <ShapeGrid shapes={D2_SHAPES} onSelect={updateShape} />
  </PopoverContent>
</Popover>
```

#### Color Pickers (Inline)
```tsx
// Standard nodes
<div className="flex items-center gap-2">
  <Label>Fill</Label>
  <ColorPicker value={fill} onChange={updateFill} />
</div>

// Class diagrams - contextual labels
<div className="flex items-center gap-2">
  <Label>Heading Color</Label>
  <ColorPicker value={fill} onChange={updateFill} />
</div>
<div className="flex items-center gap-2">
  <Label>Body Color</Label>
  <ColorPicker value={stroke} onChange={updateStroke} />
</div>

// ERD diagrams - contextual labels
<div className="flex items-center gap-2">
  <Label>Heading Color</Label>
  <ColorPicker value={fill} onChange={updateFill} />
</div>
<div className="flex items-center gap-2">
  <Label>Row Color</Label>
  <ColorPicker value={stroke} onChange={updateStroke} />
</div>
```

#### Stroke Width (Inline)
```tsx
<Input
  type="number"
  value={strokeWidth}
  onChange={(e) => updateStrokeWidth(e.target.value)}
  className="h-8 w-16 text-sm"
/>
```

---

## 5. Markdown Block Property Use Cases

### Use Case Matrix

| Markdown Type | Properties Shown | Notes |
|---------------|------------------|-------|
| **Standard Markdown** | Content, Fill Color, Stroke Color | Full editing |
| **Empty Markdown** | Content, Fill Color, Stroke Color, Font Size, Text Color | Additional font properties when empty |
| **Layer Diagram** | Content, Fill Color, Stroke Color | Labels change (Fill/Stroke instead of Background/Border) |
| **ERD/Class Titles** | Content, Fill Color, Stroke Color | Title blocks in structured diagrams |

### Example: Standard Markdown Block

```typescript
// Example D2 Code
title: |
  # System Architecture
  **Production Environment**
| {
  near: top-center
  style.fill: "#FFF3E0"
  style.stroke: "#FF9900"
}
```

**Extraction:**
```typescript
const markdown = {
  content: "# System Architecture\n**Production Environment**",
  style: {
    fill: '#FFF3E0',
    stroke: '#FF9900'
  }
};
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Content: [Textarea with markdown] │ Fill: [🎨] │ Stroke: [🎨] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar:** ❌ **NOT SHOWN** - NodeEditToolbar is only for node elements, not markdown blocks

### Example: Empty Markdown Block (Additional Properties)

```typescript
// Example D2 Code
note: "" {
  style.fill: "#E8F5E8"
  style.stroke: "#666666"
  style.font-size: 12
  style.font-color: "#333333"
}
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Content: [Empty textarea] │ Fill: [🎨] │ Stroke: [🎨] │ Font Size: [12] │ Text Color: [🎨] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar:** ❌ **NOT SHOWN** - NodeEditToolbar is only for node elements, not markdown blocks

**Note:** Font Size and Text Color only appear when markdown content is empty.

### Markdown Property Components

#### Content Textarea
```tsx
<Textarea
  value={content}
  onChange={(e) => updateMarkdown({ content: e.target.value })}
  placeholder="Enter markdown content..."
  className="min-h-[120px] text-sm font-mono"
/>
```

#### Fill/Background Color (Inline)
```tsx
<div className="flex items-center gap-2">
  <Label>Fill</Label>
  <ColorPicker value={fill} onChange={updateFill} />
</div>
```

#### Stroke/Border Color (Inline)
```tsx
<div className="flex items-center gap-2">
  <Label>Stroke</Label>
  <ColorPicker value={stroke} onChange={updateStroke} />
</div>
```

#### Font Size (Conditional - Empty Content Only)
```tsx
{!content && (
  <Input
    type="number"
    value={fontSize}
    onChange={(e) => updateStyle('font-size', e.target.value)}
    className="h-8 w-16 text-sm"
    placeholder="14"
  />
)}
```

#### Text/Font Color (Conditional - Empty Content Only)
```tsx
{!content && (
  <div className="flex items-center gap-2">
    <Label>Text Color</Label>
    <ColorPicker value={fontColor} onChange={updateFontColor} />
  </div>
)}
```

---

## 6. Edge/Connection Property Use Cases

### Use Case Matrix

| Edge Type | Properties Shown | Notes |
|-----------|------------------|-------|
| **Standard Edge** | Label, Connection Type, Stroke, Stroke Width, Stroke Dash | No icon options |
| **ERD Relationship** | Label (relationship name), Connection Type (locked) | Minimal editing |
| **Class Association** | Label, Connection Type, Styles | Full editing |
| **Sequence Message** | Label, Connection Type, Styles | Full editing |

### Example: Standard Connection

```typescript
// Example D2 Code
user -> aws_cloud.cloudfront: "HTTPS Request" {
  style.stroke: "#4CAF50"
  style.stroke-width: 2
  style.stroke-dash: 3
}
```

**Extraction:**
```typescript
const edge = {
  source: 'user',
  target: 'aws_cloud.cloudfront',
  label: 'HTTPS Request',
  connectionType: '->',
  style: {
    stroke: '#4CAF50',
    'stroke-width': 2,
    'stroke-dash': 3
  }
};
```

**Bottom Panel Display:**
```
┌──────────────────────────────────────────────────────────────────────────┐
│ Connection: user → aws_cloud.cloudfront │ Label: [HTTPS Request] │ Type: [→ Arrow ▾] │ Stroke: [🎨] │ Width: [2] │ Dash: [3] │
└──────────────────────────────────────────────────────────────────────────┘
```

**NodeEditToolbar:** ❌ **NOT SHOWN** - NodeEditToolbar is only for node elements, not edges/connections

**Note:** **NO icon-related actions** for edges/connections

### Edge Label Font Size

**Important:** Individual edges do NOT have font-size properties in the EdgeEditor. Font sizes for connection labels are set globally via the FontSizeEditor (see next section).

---

## 7. Font Size Properties (Global Settings)

### Current Implementation
`FontSizeEditor.tsx` - global font size settings for entire diagram

### Font Size Settings Breakdown

#### Node/Shape Font Size
Global font size for all node labels
```typescript
**: {
  style.font-size: 16
}
```

#### Connection Type Font Sizes (4 Types)
Separate font sizes for each connection type's labels:

1. **Forward (→)** - For `->` arrows
   ```typescript
   (* -> *)[*]: {
     style.font-size: 14
   }
   ```

2. **Backward (←)** - For `<-` arrows
   ```typescript
   (* <- *)[*]: {
     style.font-size: 14
   }
   ```

3. **Undirected (—)** - For `--` lines
   ```typescript
   (* -- *)[*]: {
     style.font-size: 14
   }
   ```

4. **Bidirectional (↔)** - For `<->` arrows
   ```typescript
   (* <-> *)[*]: {
     style.font-size: 14
   }
   ```

### Bottom Panel Integration

**When Active:** User clicks "Font Size" button on toolbar

**Display:**
```
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Shape Font Size: [16] │ Forward (→): [14] │ Backward (←): [14] │ Undirected (—): [14] │ Bidirectional (↔): [14] │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Automatically detects which connection types exist in diagram
- Only shows inputs for connection types present in code
- Icons for each connection type (ArrowRight, ArrowLeft, Minus, ArrowLeftRight)
- Horizontal layout with inline number inputs

**Reuse:** Adapt existing `FontSizeEditor` component to horizontal layout

---

## 8. Popover Usage Strategy

### When to Use Popovers

#### ✅ **ALREADY IMPLEMENTED**

1. **Icon Picker** (Node Properties) - ✅ **COMPLETE via NodeEditToolbar**
   - **Component:** `NodeEditToolbar.tsx` (src/components/canvas/)
   - **What it handles:** Add/Change/Delete icon operations
   - **Position:** Floating at bottom-center, separate from BottomPropertiesPanel
   - **Size:** `w-[400px] h-[450px]` (IconPickerModal within popover)
   - **Integration:** Uses existing `useIconPicker` hook, `IconPickerModal` component
   - **Visibility:** Shows for nodes when `!hasChildren || hasIcon`
   - **Constants:** `node-toolbar-constants.ts` (TOOLTIP_DELAY, PICKER_WIDTH, etc.)
   - **Types:** `NodeEditToolbarProps` in `canvas/types.ts`

#### 🔄 **REQUIRED Popovers** (To be implemented in BottomPropertiesPanel)

1. **Shape Selector** (Node Properties)
   - **Why:** 20+ shapes with visual preview needed
   - **Position:** `side="top"` above bottom panel
   - **Size:** `w-64` with grid layout

2. **Connection Type Selector** (Edge Properties)
   - **Why:** 4 connection types with visual arrows (→, ←, ↔, —)
   - **Position:** `side="top"`
   - **Size:** `w-48`

3. **Advanced Color Picker** (Optional Enhancement)
   - **Why:** Native color picker is limited, could add HSL/RGB inputs
   - **Position:** `side="top"`
   - **Size:** `w-64`

#### ❌ **NO Popover Needed**

1. **Label Input** - Inline text field
2. **Stroke Width** - Inline number input
3. **Stroke Dash** - Inline number input
4. **Simple Toggles** - Inline checkboxes/switches

### Popover Configuration

**Global Settings:**
```tsx
<PopoverContent
  side="top"           // Always above bottom panel
  align="center"       // Center alignment by default
  sideOffset={8}       // 8px gap from trigger
  className="p-0"      // Remove default padding for custom layouts
/>
```

---

## 9. Component Reusability

### Reuse from Existing Editors

#### FROM NodeEditor.tsx
```typescript
// ✅ REUSE
- Shape selection logic
- Label update logic
- Style update functions
- Default style constants
- calculateHintVisibility for icon suggestions

// 🔄 ADAPT (horizontal layout)
- ColorPickerField → Inline ColorPicker
- SimpleInputField → Inline Input
- FormField → Label + Input combo
```

#### FROM EdgeEditor.tsx
```typescript
// ✅ REUSE
- Connection type selection
- Label/style update logic
- Line style options

// 🔄 ADAPT
- Vertical form → Horizontal row
```

#### FROM FormFields.tsx
```typescript
// ✅ REUSE
- ColorPickerField component (adapt for inline)
- SimpleInputField component (adapt for inline)
- StyleSection logic (convert to horizontal)
```

### New Utility Functions Needed

```typescript
// src/lib/utils/bottom-panel-utils.ts

/**
 * Determine which property bar to show based on selected element
 */
export function getPropertyBarType(
  element: D2Element | null
): 'node' | 'edge' | 'markdown' | 'field' | 'font-size' | null {
  if (!element) return null;
  return element.type;
}

/**
 * Extract display properties for bottom panel (simplified version)
 */
export function extractBottomPanelProperties(
  d2Code: string,
  element: D2Element
): BottomPanelProps {
  // Implementation uses existing extractNodeInfo, hasChildren, nodeHasIcon, etc.
}

/**
 * Get contextual label for fill/stroke based on node type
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

/**
 * Check if icon actions should be shown
 * Parent nodes with children cannot have icons
 */
export function shouldShowIconActions(
  d2Code: string,
  nodeId: string
): { canAdd: boolean; canChange: boolean; canDelete: boolean } {
  const hasIcon = nodeHasIcon(d2Code, nodeId);
  const isParent = hasChildren(d2Code, nodeId);
  
  // Disable all icon actions for parent nodes with children
  if (isParent) {
    return { canAdd: false, canChange: false, canDelete: false };
  }
  
  return {
    canAdd: !hasIcon,
    canChange: hasIcon,
    canDelete: hasIcon
  };
}
```

---

## 10. Files Status Analysis

### Files to KEEP and REUSE

| File | Status | Usage in Bottom Panel |
|------|--------|----------------------|
| `D2WidgetPanel.tsx` | **REFACTOR** | Main controller logic, convert to bottom layout |
| `NodeEditor.tsx` | **REUSE LOGIC** | Property extraction, update functions |
| `EdgeEditor.tsx` | **REUSE LOGIC** | Connection editing logic |
| `FontSizeEditor.tsx` | **ADAPT** | Adapt to horizontal layout |
| `FormFields.tsx` | **REUSE** | All field components |
| `IconShapeHint.tsx` | **REUSE** | Contextual hints |
| `ShapeSelectItem.tsx` | **REUSE** | Shape dropdown items |
| `ColorPicker.tsx` | **REUSE** | Color input component |
| `constants.ts` (editors) | **REUSE** | All constants |
| `style-defaults.ts` | **REUSE** | Default styles |
| `useD2ElementParser.tsx` | **REUSE** | Element parsing hook |
| **`NodeEditToolbar.tsx`** | ✅ **DONE** | **Icon operations (Add/Change/Delete) - Separate floating toolbar** |
| **`canvas/types.ts`** | ✅ **DONE** | **NodeEditToolbarProps type definition** |
| **`node-toolbar-constants.ts`** | ✅ **DONE** | **NodeEditToolbar UI constants** |

### Files to REMOVE / NOT NEEDED

| File | Reason | Alternative |
|------|--------|-------------|
| `D2WidgetPanelHeader.tsx` | Vertical panel specific | Inline title/close in bottom bar |
| `D2WidgetPanelFooter.tsx` | Vertical panel specific | Inline action buttons |
| `LayerNodeEditor.tsx` | Nested children accordion | **Not showing nested children in bottom panel** |
| `MultiLayeredNodeEditor.tsx` | ERD children editor | **Not showing nested fields in bottom panel** |
| `NestedChildEditor.tsx` | Nested child editing | **Not needed (no nested display)** |
| `LayerChildAccordion.tsx` | Accordion for children | **Not needed (no nested display)** |
| `ChildrenMarkdownEditor.tsx` | Markdown children | **Not needed (no nested display)** |
| `FieldList.tsx` | Field list display | **Not needed for simple properties** |
| `FieldEditor.tsx` | Structured diagram fields | **Not needed for simple properties** |
| `MarkdownEditor.tsx` | Markdown block editing | **REUSE LOGIC** - Adapt for horizontal markdown bar |

### New Files to CREATE

```
src/components/properties-panel/
├── BottomPropertiesPanel.tsx           # Main container
├── NodePropertiesBar.tsx                # Node property controls (NO icon actions)
├── EdgePropertiesBar.tsx                # Edge property controls
├── MarkdownPropertiesBar.tsx            # Markdown block controls
├── FontSizePropertiesBar.tsx            # Global font size controls (adapted)
├── PropertyBarLayout.tsx                # Shared horizontal layout
├── ShapeSelectPopover.tsx               # Shape selector with popover
├── ConnectionTypePopover.tsx            # Connection type with popover
└── types.ts                             # Type definitions

❌ REMOVED: IconActionButtons.tsx - Icon operations handled by NodeEditToolbar (already exists)
```

---

## 11. Implementation Phases

### Phase 1: Foundation (Week 1)

**Goal:** Create bottom panel container and basic node properties

#### Tasks:
1. Create `BottomPropertiesPanel.tsx` container
   - Fixed bottom positioning
   - Show/hide based on selection
   - Empty state when nothing selected
   - **Save button with conditional visibility** (hasChanges state)

2. Create `NodePropertiesBar.tsx`
   - Label input (inline)
   - Basic style controls (fill, stroke, stroke-width)
   - Reuse existing update logic from `NodeEditor`
   - Track changes and update hasChanges state

3. Integrate with `DiagramChatPage.tsx`
   - Replace right-side panel
   - Position at bottom
   - Connect to existing selection state
   - Wire up save handler to onCodeUpdate

4. Create utility functions
   - `extractBottomPanelProperties()`
   - `shouldShowIconActions()`
   - `getStyleLabels()` - Contextual labels for class/ERD diagrams

**Success Criteria:**
- Bottom panel appears when node selected
- Label editing works
- Color pickers work inline
- Save button appears only when properties change
- Save button hides after save completes
- No layout breaking

---

### Phase 2: Shape Selector (Week 2)

**Goal:** Add shape selector to bottom panel

#### Tasks:
1. Create `ShapeSelectPopover.tsx`
   - Popover with shape grid
   - Visual shape icons
   - Position above bottom panel

2. ✅ **Icon Operations - ALREADY DONE**
   - NodeEditToolbar handles all icon operations
   - Add/Change/Delete icon buttons in floating toolbar
   - Icon picker integration complete
   - Conditional display based on node type (hasChildren check)

3. Coordinate NodeEditToolbar visibility
   - Show NodeEditToolbar when node selected AND (!hasChildren OR hasIcon)
   - Hide NodeEditToolbar for parent/container nodes without icons
   - Both panels visible simultaneously when applicable

**Success Criteria:**
- Shape selector opens above bottom panel
- ✅ Icon picker works via NodeEditToolbar (existing)
- Bottom panel and NodeEditToolbar coordinate properly
- No duplicate icon action buttons

---

### Phase 3: Edge & Markdown Properties (Week 3)

**Goal:** Add connection/edge editing and markdown block editing

#### Tasks:
1. Create `EdgePropertiesBar.tsx`
   - Connection info display (source → target)
   - Label input
   - Stroke style controls

2. Create `ConnectionTypePopover.tsx`
   - Connection type selector (4 types: →, ←, ↔, —)
   - Visual arrow previews
   - Popover positioning

3. Create `MarkdownPropertiesBar.tsx`
   - Content textarea (horizontal-friendly, expandable)
   - Fill/background color picker
   - Stroke/border color picker
   - Conditional font controls (size & color when empty)

4. Reuse logic from `EdgeEditor.tsx` and `MarkdownEditor.tsx`
   - Update functions
   - Style management
   - Connection type constants

**Success Criteria:**
- Edge properties show instead of node when edge selected
- Connection type selection works (4 types visible)
- Edge label editing works
- No icon buttglobal font size mode and finalize UI

#### Tasks:
1. Create `FontSizePropertiesBar.tsx`
   - Adapt `FontSizeEditor` to horizontal
   - Shape font size control
   - 4 connection type font size controls (→, ←, ↔, —)
   - Auto-detect which connection types exist in diagram
### Phase 4: Font Size & Polish (Week 4)

**Goal:** Add font size mode and finalize UI

#### Tasks:
1. Create `FontSizePropertiesBar.tsx`
   - Adapt `FontSizeEditor` to horizontal
   - Global font size controls
   - Apply/Cancel actions

2. Polish and optimize
   - Responsive design for smaller screens
   - Horizontal scroll for overflow
   - Keyboard shortcuts
   - Accessibility (ARIA labels)

3. Remove old files
   - Delete `D2WidgetPanelHeader`, `Footer`
   - Delete nested editors (`LayerNodeEditor`, etc.)
   - Clean up unused imports

4. Documentation
   - Update component docs
   - Add usage examples
   - Migration guide for developers

**Success Criteria:**
- Font size editor works in bottom panel
- UI is polished and accessible
- Old panel code removed
- All tests passing

---

### Phase 5: Testing & Optimization (Week 5)

**Goal:** Comprehensive testing and bug fixes

#### Tasks:
1. Test all node types
   - Leaf nodes with/without icons
   - Parent nodes (icon actions disabled)
   - Special diagram types:
     * ERD tables (Heading Color + Row Color)
     * Class nodes (Heading Color + Body Color)
     * Sequence diagrams

2. Test all edge types
   - Standard connections (4 types: →, ←, ↔, —)
   - ERD relationships
   - Class associations

3. Test markdown blocks
   - With content (Fill, Stroke only)
   - Empty content (Font Size, Text Color appear)
   - Different diagram types (Layer vs standard)ns
   - ERD relationships
   - Class associations

3. Cross-browser testing
   - Chrome, Firefox, Safari, Edge
   - Mobile responsive (if applicable)

4. Performance optimization
   - Debounce input updates
   - Memoize calculations
   - Optimize re-renders

**Success Criteria:**
- All use cases work correctly
- No console errors
- Performance benchmarks met
- User feedback incorporated

---

## Implementation Guidelines

### DRY Principles

1. **Reuse Extraction Logic**
   ```typescript
   // ❌ DON'T duplicate
   const label = parseLabel(d2Code, nodeId);  // New implementation
   
   // ✅ DO reuse
   const { label } = extractNodeInfo(d2Code, nodeId);  // Existing utility
   ```

2. **Reuse Update Functions**
   ```typescript
   // ❌ DON'T recreate
   const updateNodeStyle = (key, value) => { /* new logic */ };
   
   // ✅ DO reuse
   import { updateNode } from './NodeEditor';  // Existing logic
   ```

3. **Reuse Constants**
   ```typescript
   // ❌ DON'T duplicate
   const SHAPES = ['rectangle', 'circle', ...];  // New constant
   
   // ✅ DO reuse
   import { D2_SHAPES } from '@/lib/d2-parser/constants';  // Existing
   ```

### Code Organization

```typescript
// Good: Shared utilities
src/lib/utils/bottom-panel-utils.ts

// Good: Shared types
src/components/properties-panel/types.ts

// Good: Property-specific components
src/components/properties-panel/
  ├── bars/           // NodePropertiesBar, EdgePropertiesBar
  ├── controls/       // LabelInput, StyleControls
  └── popovers/       // ShapeSelectPopover, ConnectionTypePopover
```

### Regex Pattern Management

**All regex patterns MUST go to:**
```typescript
// src/lib/d2-parser/parser/regex-constants.ts

// Example additions:
export const NODE_LABEL_INLINE_REGEX = /^([^:]+):\s*"([^"]+)"\s*\{/;
export const STYLE_PROPERTY_REGEX = /^\s*style\.([a-z-]+):\s*"?([^"\n]+)"?/;
```

---

## Example: Bottom Panel Implementation

### BottomPropertiesPanel.tsx

```tsx
import { useEffect } from 'react';
import type { D2Element } from '@/lib/d2-parser/types';
import { NodePropertiesBar } from './bars/NodePropertiesBar';
import { EdgePropertiesBar } from './bars/EdgePropertiesBar';
import { FontSizePropertiesBar } from './bars/FontSizePropertiesBar';
import { cn } from '@/lib/utils';

interface BottomPropertiesPanelProps {
  element: D2Element | null;
  d2Code: string;
  onUpdate: (element: D2Element) => void;
  fontSizeMode?: boolean;
}

export function BottomPropertiesPanel({
  element,
  d2Code,
  onUpdate,
  fontSizeMode = false
}: BottomPropertiesPanelProps) {
  const [hasChanges, setHasChanges] = useState(false);
  const [modifiedElement, setModifiedElement] = useState<D2Element | null>(element);

  // Reset hasChanges when element changes
  useEffect(() => {
    setModifiedElement(element);
    setHasChanges(false);
  }, [element]);

  const handlePropertyChange = (updates: Partial<D2Element>) => {
    setModifiedElement(prev => prev ? { ...prev, ...updates } : null);
    setHasChanges(true);
  };

  const handleSave = () => {
    if (!modifiedElement) return;
    onUpdate(modifiedElement);
    setHasChanges(false);
  };
  
  if (fontSizeMode) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border shadow-lg z-30">
        <div className="flex items-center gap-4 px-6 py-3">
          <div className="flex-1">
            <FontSizePropertiesBar d2Code={d2Code} onUpdate={onUpdate} />
          </div>
          {hasChanges && (
            <Button size="sm" onClick={handleSave} variant="default">
              Save
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!element) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-muted/50 border-t border-border py-2 px-6 z-30">
        <p className="text-sm text-muted-foreground">
          Select an element to edit its properties
        </p>
      </div>
    );
  }

  return (
    <div className={cn(
      "fixed bottom-0 left-0 right-0",
      "bg-background border-t border-border shadow-lg",
      "z-30"
    )}>
      <div className="flex items-center gap-4 px-6 py-3">
        {/* Property inputs (scrollable) */}
        <div className="flex items-center gap-6 flex-1 overflow-x-auto min-w-0">
          {element.type === 'node' && (
            <NodePropertiesBar
              element={element}
              d2Code={d2Code}
              onUpdate={handlePropertyChange}
            />
          )}
          
          {element.type === 'edge' && (
            <EdgePropertiesBar
              element={element}
              d2Code={d2Code}
              onUpdate={handlePropertyChange}
            />
          )}
          
          {element.type === 'markdown' && (
            <MarkdownPropertiesBar
              element={element}
              d2Code={d2Code}
              onUpdate={handlePropertyChange}
            />
          )}
        </div>

        {/* Save button (only visible when changes detected) */}
        {hasChanges && (
          <div className="flex-shrink-0">
            <Button 
              size="sm" 
              onClick={handleSave}
              variant="default"
              className="text-xs"
            >
              Save
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
```

### NodePropertiesBar.tsx

```tsx
import { useState, useEffect } from 'react';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { ShapeSelectPopover } from '../popovers/ShapeSelectPopover';
import { IconActionButtons } from '../controls/IconActionButtons';
import { extractNodeInfo, hasChildren, nodeHasIcon } from '@/lib/services/icon-shape-optimizer';
import { shouldShowIconActions } from '@/lib/utils/bottom-panel-utils';

interface NodePropertiesBarProps {
  element: D2Element;
  d2Code: string;
  onUpdate: (element: D2Element) => void;
}

export function NodePropertiesBar({ element, d2Code, onUpdate }: NodePropertiesBarProps) {
  const node = element.data as D2Node;
  const nodeId = element.id;

  // Extract node info using existing utilities
  const nodeInfo = extractNodeInfo(d2Code, nodeId);
  const iconActions = shouldShowIconActions(d2Code, nodeId);
  const styleLabels = getStyleLabels(node.shape);
  
  const [label, setLabel] = useState(node.label || nodeInfo.label || '');
  const [shape, setShape] = useState(node.shape || nodeInfo.shape || 'rectangle');
  const [fill, setFill] = useState(node.style?.fill || '');
  const [stroke, setStroke] = useState(node.style?.stroke || '');
  const [strokeWidth, setStrokeWidth] = useState(node.style?.['stroke-width'] || 1);

  const updateNode = (updates: Partial<D2Node>) => {
    onUpdate({
      ...element,
      data: { ...node, ...updates }
    });
  };

  return (
    <>
      {/* Label */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">Label</Label>
        <Input
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            updateNode({ label: e.target.value, labelExplicit: true });
          }}
          className="h-8 w-48 text-sm"
          placeholder="Node label"
        />
      </div>

      {/* Shape Selector (Popover) */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">Shape</Label>
        <ShapeSelectPopover
          value={shape}
          onChange={(newShape) => {
            setShape(newShape);
            updateNode({ shape: newShape });
          }}
        />
      </div>

      {/* Fill Color - Contextual Label */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">{styleLabels.fillLabel}</Label>
        <ColorPicker
          value={fill}
          onChange={(newFill) => {
            setFill(newFill);
            updateNode({ style: { ...node.style, fill: newFill } });
          }}
        />
      </div>

      {/* Stroke Color - Contextual Label */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">{styleLabels.strokeLabel}</Label>
        <ColorPicker
          value={stroke}
          onChange={(newStroke) => {
            setStroke(newStroke);
            updateNode({ style: { ...node.style, stroke: newStroke } });
          }}
        />
      </div>

      {/* Stroke Width */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">Width</Label>
        <Input
          type="number"
          value={strokeWidth}
          onChange={(e) => {
            const width = Number(e.target.value);
            setStrokeWidth(width);
            updateNode({ style: { ...node.style, 'stroke-width': width } });
          }}
          className="h-8 w-16 text-sm"
          min={0}
        />
      </div>

      {/* 
        ❌ NO Icon Actions Here
        Icon operations handled by NodeEditToolbar (separate floating toolbar)
        NodeEditToolbar shows/hides based on node type automatically
      */}
    </>
  );
}
```

---

## Conclusion

This implementation provides:

✅ **Simplified UX** - Bottom panel like eraser.io  
✅ **Focused Properties** - Only selected element, no nested children  
✅ **Comprehensive Coverage** - Nodes, Edges, Markdown blocks, and Global font sizes  
✅ **Parent Node Rule** - NodeEditToolbar hidden for parent/container nodes without icons  
✅ **Contextual Labels** - Class diagrams (Heading/Body Color), ERD (Heading/Row Color)  
✅ **Markdown Support** - Full markdown editing with conditional font controls  
✅ **Connection Font Sizes** - 4 connection types (→, ←, ↔, —) with separate font sizes  
✅ **Reuse Existing Logic** - 80% code reuse from current editors  
✅ **Smart Popovers** - Only where space/complexity requires  
✅ **DRY Principles** - Single source of truth for all utilities  
✅ **Phased Approach** - Incremental, testable implementation  
✅ **Icon Operations** - ✅ **COMPLETE** - NodeEditToolbar handles all icon actions separately

**Completed Components:**
- ✅ NodeEditToolbar.tsx - Floating draggable toolbar for icon operations
- ✅ canvas/types.ts - NodeEditToolbarProps type definition
- ✅ node-toolbar-constants.ts - UI constants following DRY principles

**Remaining Work:**
- BottomPropertiesPanel - Main panel for node/edge/markdown properties
- NodePropertiesBar - Shape, label, colors (NO icon buttons)
- EdgePropertiesBar, MarkdownPropertiesBar, FontSizePropertiesBar
- Shape and connection type popovers

**Total Estimated Timeline:** 4 weeks (reduced from 5)  
**Files to Remove:** 8 (nested editor components)  
**Files to Create:** 7 (bottom panel components, no IconActionButtons needed)  
**Net Code Reduction:** ~35% less code overall (improved from 30%)
