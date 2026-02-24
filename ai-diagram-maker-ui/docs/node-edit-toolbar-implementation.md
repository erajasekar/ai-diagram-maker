# Node Edit Toolbar — Implementation Guide

Replaces the two inline icon edit bar blocks in `DiagramChatPage.tsx` with a polished, draggable, extensible floating toolbar built on `@radix-ui/react-toolbar` and shadcn primitives.

---

## Overview

```
Current state (inline in DiagramChatPage.tsx, lines 930–1016):
  Two raw <div> blocks with absolute positioning — no drag, no tooltips, no abstraction.

Target state:
  src/components/ui/toolbar.tsx         ← shadcn-style Radix Toolbar wrapper (reusable primitive)
  src/components/canvas/NodeEditToolbar.tsx  ← draggable floating toolbar for node editing
  DiagramChatPage.tsx                   ← uses <NodeEditToolbar> instead of inline divs
```

Toolbar appearance:

```
Node with icon:     [ ⠿ | ● server  | — | 🖼 Change Icon | 🗑 Remove Icon ]
Node without icon:  [ ⠿ | ● server  | — | ➕  Add Icon                   ]
```

---

## Step 1 — Install `@radix-ui/react-toolbar`

```bash
npm install @radix-ui/react-toolbar
```

---

## Step 2 — Create `src/components/ui/toolbar.tsx`

This is a shadcn-style wrapper around the Radix Toolbar primitive. Follow the same pattern as the existing `toggle.tsx` and `separator.tsx` files in the project.

```tsx
"use client"

import * as React from "react"
import * as ToolbarPrimitive from "@radix-ui/react-toolbar"
import { cn } from "@/lib/utils"

const Toolbar = React.forwardRef<
  React.ElementRef<typeof ToolbarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <ToolbarPrimitive.Root
    ref={ref}
    className={cn("flex items-center gap-0.5", className)}
    {...props}
  />
))
Toolbar.displayName = ToolbarPrimitive.Root.displayName

const ToolbarSeparator = React.forwardRef<
  React.ElementRef<typeof ToolbarPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <ToolbarPrimitive.Separator
    ref={ref}
    className={cn("mx-1 w-px self-stretch bg-border", className)}
    {...props}
  />
))
ToolbarSeparator.displayName = ToolbarPrimitive.Separator.displayName

const ToolbarButton = React.forwardRef<
  React.ElementRef<typeof ToolbarPrimitive.Button>,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.Button>
>(({ className, ...props }, ref) => (
  <ToolbarPrimitive.Button
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
      "hover:bg-accent hover:text-accent-foreground",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
      "disabled:pointer-events-none disabled:opacity-50",
      "size-8 [&_svg]:size-4 [&_svg]:shrink-0",
      className
    )}
    {...props}
  />
))
ToolbarButton.displayName = ToolbarPrimitive.Button.displayName

const ToolbarLink = React.forwardRef<
  React.ElementRef<typeof ToolbarPrimitive.Link>,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.Link>
>(({ className, ...props }, ref) => (
  <ToolbarPrimitive.Link
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
      "hover:bg-accent hover:text-accent-foreground",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className
    )}
    {...props}
  />
))
ToolbarLink.displayName = ToolbarPrimitive.Link.displayName

const ToolbarToggleGroup = React.forwardRef<
  React.ElementRef<typeof ToolbarPrimitive.ToggleGroup>,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.ToggleGroup>
>(({ className, ...props }, ref) => (
  <ToolbarPrimitive.ToggleGroup
    ref={ref}
    className={cn("flex items-center gap-0.5", className)}
    {...props}
  />
))
ToolbarToggleGroup.displayName = ToolbarPrimitive.ToggleGroup.displayName

const ToolbarToggleItem = React.forwardRef<
  React.ElementRef<typeof ToolbarPrimitive.ToggleItem>,
  React.ComponentPropsWithoutRef<typeof ToolbarPrimitive.ToggleItem>
>(({ className, ...props }, ref) => (
  <ToolbarPrimitive.ToggleItem
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
      "hover:bg-accent hover:text-accent-foreground",
      "data-[state=on]:bg-accent data-[state=on]:text-accent-foreground",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      "disabled:pointer-events-none disabled:opacity-50",
      "size-8 [&_svg]:size-4 [&_svg]:shrink-0",
      className
    )}
    {...props}
  />
))
ToolbarToggleItem.displayName = ToolbarPrimitive.ToggleItem.displayName

export {
  Toolbar,
  ToolbarSeparator,
  ToolbarButton,
  ToolbarLink,
  ToolbarToggleGroup,
  ToolbarToggleItem,
}
```

---

## Step 3 — Create `src/components/canvas/NodeEditToolbar.tsx`

This is the draggable floating toolbar for node icon editing. It is self-contained — the Popover and IconPickerModal are managed internally.

```tsx
"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { GripVertical, ImageUp, ImageOff, ImagePlus } from "lucide-react";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/toolbar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { IconPickerModal } from "@/components/diagram/icon-picker";
import { cn } from "@/lib/utils";

interface NodeEditToolbarProps {
  /** The currently selected node ID */
  selectedNodeId: string;
  /** Whether the node already has an icon assigned */
  hasIcon: boolean;
  /** Whether the icon picker popover is open */
  isPickerOpen: boolean;
  /** Current icon URL on the node (null if none) */
  currentIconUrl: string | null;
  /** The full D2 code string (used by IconPickerModal for context) */
  d2Code: string;
  /** Open the picker for a given node — pass currentIconUrl or null for "add" */
  onOpenPicker: (nodeId: string, currentIconUrl: string | null) => void;
  /** Close the picker */
  onClosePicker: () => void;
  /** Called when the user selects an icon in the picker */
  onSelectIcon: (iconUrl: string) => void;
  /** Called when the user clicks Delete icon */
  onDeleteIcon: () => void;
}

export function NodeEditToolbar({
  selectedNodeId,
  hasIcon,
  isPickerOpen,
  currentIconUrl,
  d2Code,
  onOpenPicker,
  onClosePicker,
  onSelectIcon,
  onDeleteIcon,
}: NodeEditToolbarProps) {
  // null = use default bottom-center CSS; {x,y} = user has dragged to a custom position
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  // Reset to default position whenever a different node is selected
  useEffect(() => {
    setDragPos(null);
  }, [selectedNodeId]);

  // Drag state stored in refs (not state) to avoid re-renders during drag
  const isDragging = useRef(false);
  const dragStartPointer = useRef({ x: 0, y: 0 });
  const dragStartPos = useRef({ x: 0, y: 0 });
  const toolbarRef = useRef<HTMLDivElement>(null);

  const handleDragPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      isDragging.current = true;

      // Capture pointer so we keep receiving events even if mouse leaves the element
      e.currentTarget.setPointerCapture(e.pointerId);

      dragStartPointer.current = { x: e.clientX, y: e.clientY };

      // If we haven't dragged before, calculate current position from the DOM
      if (!dragPos && toolbarRef.current) {
        const rect = toolbarRef.current.getBoundingClientRect();
        const parentRect = toolbarRef.current.offsetParent?.getBoundingClientRect();
        dragStartPos.current = {
          x: rect.left - (parentRect?.left ?? 0),
          y: rect.top - (parentRect?.top ?? 0),
        };
      } else {
        dragStartPos.current = dragPos ?? { x: 0, y: 0 };
      }
    },
    [dragPos]
  );

  const handleDragPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging.current) return;
      const dx = e.clientX - dragStartPointer.current.x;
      const dy = e.clientY - dragStartPointer.current.y;
      setDragPos({
        x: dragStartPos.current.x + dx,
        y: dragStartPos.current.y + dy,
      });
    },
    []
  );

  const handleDragPointerUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  // Build dynamic positioning style
  const positionStyle: React.CSSProperties = dragPos
    ? { position: "absolute", left: dragPos.x, top: dragPos.y }
    : {
        position: "absolute",
        bottom: "1rem",
        left: "50%",
        transform: "translateX(-50%)",
      };

  return (
    <TooltipProvider delayDuration={400}>
      <div
        ref={toolbarRef}
        style={{ ...positionStyle, zIndex: 40 }}
        className="pointer-events-auto"
      >
        <Toolbar
          aria-label="Node actions"
          className={cn(
            "h-10 px-1.5 rounded-xl",
            "bg-background/95 backdrop-blur-sm",
            "border border-border shadow-lg",
            "select-none"
          )}
        >
          {/* ── Drag handle ── */}
          <div
            className="flex items-center px-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors touch-none"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerUp}
            aria-label="Drag to reposition"
          >
            <GripVertical className="size-4" />
          </div>

          {/* ── Node label chip ── */}
          <span className="mx-1.5 max-w-[120px] truncate text-xs text-muted-foreground font-mono">
            {selectedNodeId}
          </span>

          <ToolbarSeparator />

          {hasIcon ? (
            <>
              {/* ── Change icon (opens picker popover) ── */}
              <Popover
                open={isPickerOpen}
                onOpenChange={(open) => {
                  if (open) {
                    onOpenPicker(selectedNodeId, currentIconUrl);
                  } else {
                    onClosePicker();
                  }
                }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                      <ToolbarButton aria-label="Change icon">
                        <ImageUp />
                      </ToolbarButton>
                    </PopoverTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="top">Change icon</TooltipContent>
                </Tooltip>

                <PopoverContent
                  className="w-[400px] h-[450px] p-0"
                  side="top"
                  align="center"
                  sideOffset={8}
                >
                  <IconPickerModal
                    onClose={onClosePicker}
                    onSelectIcon={onSelectIcon}
                    currentIconUrl={currentIconUrl}
                    nodeId={selectedNodeId}
                    d2Code={d2Code}
                  />
                </PopoverContent>
              </Popover>

              {/* ── Delete icon ── */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToolbarButton
                    aria-label="Remove icon"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={onDeleteIcon}
                  >
                    <ImageOff />
                  </ToolbarButton>
                </TooltipTrigger>
                <TooltipContent side="top">Remove icon</TooltipContent>
              </Tooltip>
            </>
          ) : (
            /* ── Add icon (opens picker popover) ── */
            <Popover
              open={isPickerOpen}
              onOpenChange={(open) => {
                if (open) {
                  onOpenPicker(selectedNodeId, null);
                } else {
                  onClosePicker();
                }
              }}
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <ToolbarButton aria-label="Add icon">
                      <ImagePlus />
                    </ToolbarButton>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">Add icon</TooltipContent>
              </Tooltip>

              <PopoverContent
                className="w-[400px] h-[450px] p-0"
                side="top"
                align="center"
                sideOffset={8}
              >
                <IconPickerModal
                  onClose={onClosePicker}
                  onSelectIcon={onSelectIcon}
                  currentIconUrl={null}
                  nodeId={selectedNodeId}
                  d2Code={d2Code}
                />
              </PopoverContent>
            </Popover>
          )}
        </Toolbar>
      </div>
    </TooltipProvider>
  );
}
```

> **Note:** `src/components/ui/tooltip.tsx` must exist in the project. It already does — it was listed in the existing UI components.

---

## Step 4 — Update `src/components/DiagramChatPage.tsx`

### 4a — Add the import at the top of the file

After the existing imports, add:

```tsx
import { NodeEditToolbar } from '@/components/canvas/NodeEditToolbar';
```

### 4b — Remove the two inline toolbar blocks

Delete the entire block from line 930 to line 1016. That is, remove:

```
{/* Icon Picker Button - Bottom, slightly right of center, stacked below modal when open */}
{/* Only show if node has an icon (not just container with child icons) */}
{viewMode === 'code' && d2Processor.selectedDiagramId && !fontSizeEditorOpen && d2Processor.selectedDiagramId !== lastIconUpdatedNodeId && nodeHasIcon(...) && (
  <div className="absolute left-1/2 -translate-x-1/10 bottom-2 z-40 ...">
    ...
  </div>
)}

{/* Add Icon Button - Show for nodes without icon and without nested children */}
{viewMode === 'code' && d2Processor.selectedDiagramId && !fontSizeEditorOpen && d2Processor.selectedDiagramId !== lastIconUpdatedNodeId && !nodeHasIcon(...) && !hasChildren(...) && (
  <div className="absolute left-1/2 -translate-x-1/10 bottom-2 z-40 ...">
    ...
  </div>
)}
```

### 4c — Replace with `<NodeEditToolbar>`

In the same location (inside the `flex-1 flex-col lg:flex-row` container, after the Widget Panel block), add:

```tsx
{/* Node Edit Toolbar — floating icon actions for selected node */}
{viewMode === 'code'
  && d2Processor.selectedDiagramId
  && !fontSizeEditorOpen
  && d2Processor.selectedDiagramId !== lastIconUpdatedNodeId
  && (nodeHasIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId)
    || !hasChildren(d2Processor.editableD2Code, d2Processor.selectedDiagramId))
  && (
  <NodeEditToolbar
    selectedNodeId={d2Processor.selectedDiagramId}
    hasIcon={nodeHasIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId)}
    isPickerOpen={iconPicker.isOpen}
    currentIconUrl={iconPicker.currentIconUrl}
    d2Code={d2Processor.editableD2Code}
    onOpenPicker={iconPicker.openPicker}
    onClosePicker={iconPicker.closePicker}
    onSelectIcon={iconPicker.selectIcon}
    onDeleteIcon={() => {
      iconPicker.deleteIcon(d2Processor.selectedDiagramId ?? undefined);
      setLastIconUpdatedNodeId(d2Processor.selectedDiagramId);
    }}
  />
)}
```

> **Important — visibility condition explained:**
> - The original "change/delete" block showed when `nodeHasIcon` was `true`
> - The original "add" block showed when `!nodeHasIcon && !hasChildren`
> - The combined condition `(nodeHasIcon || !hasChildren)` preserves both cases:
>   - If `hasIcon` → show (change + delete)
>   - If `!hasIcon && !hasChildren` → show (add)
>   - If `!hasIcon && hasChildren` → hide (a container node with nested children; adding an icon doesn't make sense)

### 4d — Clean up now-unused imports

After the changes, check if `ImageUp`, `ImageOff`, `ImagePlus` are still used elsewhere in `DiagramChatPage.tsx`. If not, remove them from the lucide-react import line:

```tsx
// Before (line ~35):
import { ..., ImageUp, ImageOff, ImagePlus } from 'lucide-react';

// After (remove the three image icons if unused):
import { ..., /* ImageUp, ImageOff, ImagePlus removed */ } from 'lucide-react';
```

Also remove the two inline `Popover`/`PopoverTrigger`/`PopoverContent` usages that were in the deleted blocks. If `Popover`, `PopoverContent`, `PopoverTrigger` are not used anywhere else in the file, remove them from the import:

```tsx
// Remove this line if no longer needed:
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
```

---

## Verification Checklist

After implementing, verify the following:

- [ ] `npm run build` completes without errors
- [ ] Clicking a node in Code mode shows the floating toolbar at the bottom-center of the canvas
- [ ] Toolbar displays "Change Icon" + "Remove Icon" when the node has an icon
- [ ] Toolbar displays "Add Icon" when the node has no icon and no children
- [ ] Toolbar does NOT appear for container nodes that have nested children and no icon
- [ ] Hovering each button shows the correct tooltip label
- [ ] Clicking "Change Icon" / "Add Icon" opens the icon picker popover above the toolbar
- [ ] Selecting an icon from the picker updates the diagram and hides the toolbar (lastIconUpdatedNodeId)
- [ ] Clicking "Remove Icon" deletes the icon and hides the toolbar
- [ ] Dragging the grip handle repositions the toolbar freely within the canvas
- [ ] Selecting a different node resets the toolbar back to the default bottom-center position
- [ ] Arrow keys move keyboard focus between toolbar buttons (Radix Toolbar roving tabIndex)

---

## Extending the Toolbar in the Future

The toolbar is built for extension. Examples of things you can add inside `<Toolbar>` in `NodeEditToolbar.tsx` with zero structural changes:

### Add an inline editable node label

```tsx
import { Input } from "@/components/ui/input";

// Inside <Toolbar>, after ToolbarSeparator:
<ToolbarSeparator />
<Input
  className="h-7 w-36 text-xs border-0 bg-transparent focus-visible:ring-1 focus-visible:ring-ring"
  value={nodeLabel}
  onChange={(e) => onLabelChange(e.target.value)}
  onBlur={onLabelBlur}
  placeholder="Label..."
/>
```

### Add a shape/style picker popover

```tsx
import { Shapes } from "lucide-react";

<Popover>
  <Tooltip>
    <TooltipTrigger asChild>
      <PopoverTrigger asChild>
        <ToolbarButton aria-label="Change shape">
          <Shapes />
        </ToolbarButton>
      </PopoverTrigger>
    </TooltipTrigger>
    <TooltipContent side="top">Change shape</TooltipContent>
  </Tooltip>
  <PopoverContent side="top" className="w-64 p-3">
    {/* your shape picker content */}
  </PopoverContent>
</Popover>
```

### Add a size/scale select dropdown

```tsx
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

<ToolbarSeparator />
<Select value={size} onValueChange={onSizeChange}>
  <SelectTrigger className="h-7 w-24 text-xs border-0 bg-transparent focus:ring-1">
    <SelectValue placeholder="Size" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="sm">Small</SelectItem>
    <SelectItem value="md">Medium</SelectItem>
    <SelectItem value="lg">Large</SelectItem>
  </SelectContent>
</Select>
```

### Add an overflow menu for less-common actions

```tsx
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

<ToolbarSeparator />
<DropdownMenu>
  <Tooltip>
    <TooltipTrigger asChild>
      <DropdownMenuTrigger asChild>
        <ToolbarButton aria-label="More options">
          <MoreHorizontal />
        </ToolbarButton>
      </DropdownMenuTrigger>
    </TooltipTrigger>
    <TooltipContent side="top">More</TooltipContent>
  </Tooltip>
  <DropdownMenuContent side="top" align="end">
    <DropdownMenuItem>Duplicate node</DropdownMenuItem>
    <DropdownMenuItem className="text-destructive">Delete node</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```
