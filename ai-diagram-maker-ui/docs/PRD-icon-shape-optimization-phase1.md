# PRD: Icon Shape Optimization - Phase 1

**Product Requirements Document**  
**Version**: 1.0  
**Date**: February 9, 2026  
**Status**: Ready for Development  
**Phase**: Phase 1 - Heuristic Shape Intelligence + Edit Widget Enhancements

---

## Executive Summary

This PRD defines Phase 1 implementation of icon shape optimization for AI Diagram Maker. This phase focuses on **heuristic-based shape intelligence** and **edit widget enhancements** to improve diagram visual quality when icons are enabled.

**Key Features**:
1. Automatic shape optimization using heuristic rules (no AI/LLM required)
2. Enhanced NodeEditor with contextual hints and visual indicators
3. One-click "Apply Now" action for shape optimization
4. Configurable thresholds for easy tuning

**Scope**: This phase does **NOT** include AI-powered icon search integration. It uses the existing icon search service and focuses solely on shape optimization logic and UX enhancements.

---

## Goals & Objectives

### Primary Goals

1. **Automatic Shape Optimization**: When icons are added, automatically decide if `shape: image` should be used for better visual presentation
2. **User Discovery**: Help users discover shape optimization through contextual UI hints
3. **Easy Customization**: Allow users to quickly apply or adjust shape decisions
4. **Maintainability**: Make heuristic thresholds easily configurable for tuning

### Success Criteria

- ✅ 85%+ of shape decisions are visually appropriate
- ✅ <20% manual override rate
- ✅ Zero performance impact (<5ms per node)
- ✅ Increase in edit widget usage for shape customization
- ✅ Positive user feedback on diagram visual quality

### Non-Goals (Out of Scope for Phase 1)

- ❌ AI-powered icon selection from top N candidates
- ❌ Smart icon search service integration
- ❌ LLM-based shape decisions
- ❌ Multi-node optimization considering relationships
- ❌ User preference learning

---

## Background & Context

### Current Behavior

When icons are enabled (via Sparkles button):
1. System searches for icons using existing search service (limit=1)
2. Icons are added as `icon: <url>` property to nodes
3. Nodes retain their original shapes (usually `rectangle`)

**Problem**: Icons in rectangles don't always look optimal. Some icons (logos, service icons) look better as standalone shapes (`shape: image`) without containers.

### D2 Shape Behavior

**Icon Overlay** (Current):
```d2
AWS: {
  shape: rectangle
  icon: https://icons.terrastruct.com/aws.svg
}
```
Result: Icon inside a rectangular container

**Standalone Icon** (Better for logos):
```d2
AWS: {
  shape: image
  icon: https://icons.terrastruct.com/aws.svg
}
```
Result: Icon displayed without container, cleaner appearance

### User Pain Points

1. Users don't know that `shape: image` exists or improves icon display
2. Users must manually edit each node via NodeEditor to change shape
3. No visual indicators that optimization is possible
4. Inconsistent diagram aesthetics when mixing icons on shapes

---

## User Stories

### Primary User Stories

**US-1**: As a user, when I enable icons, I want the system to automatically use standalone shapes for logo-like nodes so my diagrams look professional without manual editing.

**US-2**: As a user, when I open the edit panel for a node with an icon, I want to see a hint suggesting shape optimization so I can learn about this feature.

**US-3**: As a user, I want a quick "Apply Now" button to change the shape to `image` without understanding D2 syntax, so I can optimize my diagram quickly.

**US-4**: As a user editing a node shape, I want visual indicators showing that `image` shape is recommended for icons, so I can make informed decisions.

### Developer User Stories

**US-5**: As a developer, I want shape decision thresholds defined as constants so I can easily tune them based on feedback without touching core logic.

**US-6**: As a developer, I want comprehensive unit tests for shape decision logic so I can confidently make changes.

---

## Functional Requirements

### Feature 1: Automatic Shape Optimization

**FR-1.1**: System MUST analyze node context before inserting icons

**FR-1.2**: System MUST apply heuristic rules to decide if `shape: image` should be used

**FR-1.3**: Heuristic rules MUST consider:
- Node label presence and length
- Whether node is a container
- Number of connections
- Current shape (don't override non-rectangle shapes)

**FR-1.4**: When `shape: image` is appropriate, system MUST add both `icon: <url>` and `shape: image` properties

**FR-1.5**: When `shape: image` is NOT appropriate, system MUST add only `icon: <url>` property (default overlay)

**FR-1.6**: Decision thresholds MUST be configurable via constants file

**FR-1.7**: Shape decision MUST complete in <5ms per node (no API calls)

### Feature 2: Enhanced NodeEditor - Contextual Hint

**FR-2.1**: When NodeEditor opens for a node with an icon AND shape is NOT `image`, system MUST display a contextual hint

**FR-2.2**: Hint MUST include:
- Brief explanation of benefit ("display icon without container for cleaner look")
- Quick "Apply Now" button
- Dismissable (not blocking)

**FR-2.3**: Hint MUST NOT show for:
- Nodes without icons
- Nodes already using `shape: image`
- Container nodes (inappropriate for shape: image)

**FR-2.4**: "Apply Now" button MUST immediately change node shape to `image` without closing editor

**FR-2.5**: Hint MUST use subtle, non-intrusive styling (Alert component with info style)

### Feature 3: Enhanced Shape Selector

**FR-3.1**: When node has an icon, `image` shape option in dropdown MUST show visual indicator

**FR-3.2**: Visual indicator MUST include:
- Badge or label saying "Recommended for icons"
- Subtle highlight (e.g., light blue background)
- Brief description below the shape name

**FR-3.3**: Indicator MUST only show when node has an icon

**FR-3.4**: Selecting `image` shape MUST update node immediately (existing behavior)

---

## Technical Specifications

### Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│               Icon Enrichment Flow                      │
│                                                         │
│  User enables icons                                     │
│         │                                               │
│         ▼                                               │
│  Extract nodes from D2                                  │
│         │                                               │
│         ▼                                               │
│  For each node:                                         │
│    1. Search icon (existing API, limit=1)              │
│    2. Analyze node context ← NEW                       │
│    3. Apply heuristic rules ← NEW                      │
│    4. Decide shape (image or default) ← NEW            │
│    5. Insert icon + shape into D2 ← MODIFIED           │
│         │                                               │
│         ▼                                               │
│  Render diagram                                         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│               Edit Widget Flow                          │
│                                                         │
│  User clicks node                                       │
│         │                                               │
│         ▼                                               │
│  NodeEditor opens                                       │
│         │                                               │
│         ▼                                               │
│  Check if node has icon && shape != image ← NEW        │
│         │                                               │
│         ├─ YES → Show hint with "Apply Now" ← NEW      │
│         │                                               │
│         └─ NO  → Show normal editor                     │
│                                                         │
│  Shape selector shows recommendation ← NEW              │
└─────────────────────────────────────────────────────────┘
```

### Files to Create/Modify

#### New Files

**1. `src/lib/constants/icon-shape-config.ts`** (NEW)
- Configurable thresholds for shape decisions
- Easy to update without touching core logic

**2. `src/lib/services/icon-shape-optimizer.ts`** (NEW)
- Shape decision logic
- Node context analysis functions
- Heuristic evaluation functions

#### Files to Modify

**3. `src/lib/services/d2-icon-enrichment.ts`** (MODIFY)
- Import shape optimizer
- Call shape decision before inserting icon
- Pass shape decision to insert function

**4. `src/lib/services/d2-node-extraction.ts`** (MODIFY)
- Update `insertIconIntoNode()` to accept shape parameter
- Add logic to insert `shape: image` when needed

**5. `src/components/editor/editors/NodeEditor.tsx`** (MODIFY)
- Add contextual hint Alert component
- Add "Apply Now" button logic
- Enhance shape selector with visual indicators

**6. `src/components/editor/editors/MultiLayeredNodeEditor.tsx`** (MODIFY - if needed)
- Apply same enhancements as NodeEditor

---

## Detailed Implementation Specifications

### 1. Configuration File

**File**: `src/lib/constants/icon-shape-config.ts`

```typescript
/**
 * Configuration for icon shape optimization heuristics
 * 
 * These constants control when the system automatically applies
 * shape: image to nodes with icons.
 * 
 * Adjust these values based on user feedback and visual testing.
 */

export const ICON_SHAPE_CONFIG = {
  /**
   * Maximum label length to consider node as "short label"
   * Nodes with labels <= this length are candidates for shape: image
   * 
   * Examples: "AWS" (3), "DB" (2), "API" (3)
   * 
   * @default 3
   */
  MAX_SHORT_LABEL_LENGTH: 3,

  /**
   * Maximum connection count for standalone icon shape
   * Nodes with connections <= this count can use shape: image
   * 
   * Rationale: Nodes with many connections need visual boundaries
   * 
   * @default 1
   */
  MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 1,

  /**
   * Shapes that should never be automatically changed
   * These shapes have specific purposes and shouldn't be overridden
   */
  PROTECTED_SHAPES: [
    'circle',
    'diamond',
    'hexagon',
    'cloud',
    'person',
    'sql_table',
    'class',
  ] as const,

  /**
   * Enable/disable shape optimization globally
   * Useful for feature flagging or A/B testing
   * 
   * @default true
   */
  ENABLE_SHAPE_OPTIMIZATION: true,

  /**
   * Enable/disable edit widget enhancements
   * Controls hints and visual indicators in NodeEditor
   * 
   * @default true
   */
  ENABLE_EDIT_HINTS: true,
} as const;

/**
 * Type-safe access to protected shapes
 */
export type ProtectedShape = typeof ICON_SHAPE_CONFIG.PROTECTED_SHAPES[number];
```

---

### 2. Shape Optimizer Service

**File**: `src/lib/services/icon-shape-optimizer.ts`

```typescript
/**
 * Icon Shape Optimizer Service
 * 
 * Provides heuristic-based shape optimization for nodes with icons.
 * Uses configurable thresholds from icon-shape-config.ts
 */

import { ICON_SHAPE_CONFIG } from '@/lib/constants/icon-shape-config';

/**
 * Node context information for shape decisions
 */
export interface NodeContext {
  // Identity
  id: string;
  label?: string;

  // Structure
  hasLabel: boolean;
  labelLength: number;
  isContainer: boolean;

  // Connections
  connectionCount: number;

  // Current state
  currentShape?: string;
  hasIcon: boolean;
}

/**
 * Analyze a node's context from D2 code
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node to analyze
 * @returns NodeContext with structural information
 */
export function analyzeNodeContext(
  d2Code: string,
  nodeId: string
): NodeContext {
  // Extract basic node info
  const nodeInfo = extractNodeInfo(d2Code, nodeId);
  
  // Determine if node has a label
  const hasLabel = !!(nodeInfo.label && nodeInfo.label !== nodeId);
  const labelLength = nodeInfo.label?.length || 0;
  
  // Check if node is a container (has children)
  const isContainer = hasChildren(d2Code, nodeId);
  
  // Count connections (edges)
  const connectionCount = countConnections(d2Code, nodeId);
  
  // Check if node already has an icon
  const hasIcon = nodeHasIcon(d2Code, nodeId);
  
  return {
    id: nodeId,
    label: nodeInfo.label,
    hasLabel,
    labelLength,
    isContainer,
    connectionCount,
    currentShape: nodeInfo.shape,
    hasIcon,
  };
}

/**
 * Decide if a node should use shape: image
 * 
 * Uses heuristic rules with configurable thresholds.
 * Fast, deterministic, no API calls.
 * 
 * @param context - Node context information
 * @returns true if shape: image should be applied
 */
export function shouldUseImageShape(context: NodeContext): boolean {
  // Feature flag check
  if (!ICON_SHAPE_CONFIG.ENABLE_SHAPE_OPTIMIZATION) {
    return false;
  }
  
  // Never override protected shapes
  if (context.currentShape && 
      ICON_SHAPE_CONFIG.PROTECTED_SHAPES.includes(context.currentShape as any)) {
    return false;
  }
  
  // Don't override existing non-rectangle shapes
  if (context.currentShape && context.currentShape !== 'rectangle') {
    return false;
  }
  
  // Don't use image shape for containers
  // Containers need visual boundaries for their children
  if (context.isContainer) {
    return false;
  }
  
  // Rule 1: Unlabeled nodes → Use image shape
  // The icon IS the node, no text needed
  if (!context.hasLabel) {
    return true;
  }
  
  // Rule 2: Short labels + few connections → Use image shape
  // Examples: "AWS", "DB", "API" with 0-1 connections
  // These are likely service icons or logos
  if (
    context.labelLength <= ICON_SHAPE_CONFIG.MAX_SHORT_LABEL_LENGTH &&
    context.connectionCount <= ICON_SHAPE_CONFIG.MAX_CONNECTIONS_FOR_IMAGE_SHAPE
  ) {
    return true;
  }
  
  // Default: Use regular shape with icon overlay
  // This works well for labeled nodes with multiple connections
  return false;
}

/**
 * Extract basic node information from D2 code
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns Node information (label, shape, etc.)
 */
function extractNodeInfo(
  d2Code: string,
  nodeId: string
): { label?: string; shape?: string } {
  const lines = d2Code.split('\n');
  let inNodeBlock = false;
  let braceCount = 0;
  
  let label: string | undefined;
  let shape: string | undefined;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    // Check for node definition
    if (!inNodeBlock) {
      // Match: "nodeId:" or "nodeId: Label" or "nodeId: Label {"
      const nodeMatch = trimmed.match(new RegExp(`^${escapeRegex(nodeId)}(?::\\s*([^{]+)?)?\\s*({?)$`));
      
      if (nodeMatch) {
        inNodeBlock = true;
        
        // Extract label if present
        if (nodeMatch[1]) {
          label = nodeMatch[1].trim();
        }
        
        // Count opening brace if present
        if (nodeMatch[2]) {
          braceCount = 1;
        }
        
        continue;
      }
    }
    
    // If inside node block, look for properties
    if (inNodeBlock && braceCount > 0) {
      // Track braces
      braceCount += (trimmed.match(/{/g) || []).length;
      braceCount -= (trimmed.match(/}/g) || []).length;
      
      // Extract label property
      const labelMatch = trimmed.match(/^label:\s*(.+)$/);
      if (labelMatch) {
        label = labelMatch[1].trim().replace(/^["']|["']$/g, '');
      }
      
      // Extract shape property
      const shapeMatch = trimmed.match(/^shape:\s*(\w+)$/);
      if (shapeMatch) {
        shape = shapeMatch[1];
      }
      
      // Exit node block when braces balanced
      if (braceCount === 0) {
        break;
      }
    }
  }
  
  return { label, shape };
}

/**
 * Check if a node has children (is a container)
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns true if node has children
 */
function hasChildren(d2Code: string, nodeId: string): boolean {
  const lines = d2Code.split('\n');
  let inNodeBlock = false;
  let braceCount = 0;
  let depth = 0;
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Find node block start
    if (!inNodeBlock && trimmed.startsWith(`${nodeId}:`)) {
      inNodeBlock = true;
      if (trimmed.includes('{')) {
        braceCount = 1;
        depth = line.search(/\S/); // Indentation level
      }
      continue;
    }
    
    if (inNodeBlock && braceCount > 0) {
      // Update brace count
      braceCount += (trimmed.match(/{/g) || []).length;
      braceCount -= (trimmed.match(/}/g) || []).length;
      
      // Check for child nodes (indented more than parent)
      const lineIndent = line.search(/\S/);
      if (lineIndent > depth && trimmed.match(/^[a-zA-Z_][\w\-]*:/)) {
        return true; // Found a child node
      }
      
      // Exit when braces balanced
      if (braceCount === 0) {
        break;
      }
    }
  }
  
  return false;
}

/**
 * Count connections (edges) for a node
 * 
 * Counts edges where node is source or target
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns Number of connections
 */
export function countConnections(d2Code: string, nodeId: string): number {
  // Escape special regex characters in nodeId
  const escapedId = escapeRegex(nodeId);
  
  // Pattern matches edges where nodeId is source or target
  // Matches: nodeId -> other, other -> nodeId, nodeId -- other, etc.
  const edgePattern = new RegExp(
    `(^|\\s)${escapedId}\\s*(->|<-|--|<->)\\s*[a-zA-Z_][\\w\\-]*|` +
    `[a-zA-Z_][\\w\\-]*\\s*(->|<-|--|<->)\\s*${escapedId}($|\\s|:)`,
    'gm'
  );
  
  const matches = d2Code.match(edgePattern) || [];
  return matches.length;
}

/**
 * Check if a node already has an icon property
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns true if node has icon
 */
function nodeHasIcon(d2Code: string, nodeId: string): boolean {
  const lines = d2Code.split('\n');
  let inNodeBlock = false;
  let braceCount = 0;
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Find node block
    if (!inNodeBlock && trimmed.startsWith(`${nodeId}:`)) {
      inNodeBlock = true;
      if (trimmed.includes('{')) {
        braceCount = 1;
      }
      continue;
    }
    
    if (inNodeBlock && braceCount > 0) {
      // Check for icon property
      if (trimmed.match(/^icon:\s*.+$/)) {
        return true;
      }
      
      // Track braces
      braceCount += (trimmed.match(/{/g) || []).length;
      braceCount -= (trimmed.match(/}/g) || []).length;
      
      if (braceCount === 0) {
        break;
      }
    }
  }
  
  return false;
}

/**
 * Escape special regex characters
 * 
 * @param str - String to escape
 * @returns Escaped string safe for regex
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
```

---

### 3. Update Icon Enrichment Service

**File**: `src/lib/services/d2-icon-enrichment.ts`

**Changes Required**:

```typescript
// ADD IMPORTS at top of file
import { analyzeNodeContext, shouldUseImageShape } from './icon-shape-optimizer';

// MODIFY enrichD2WithIcons function
export async function enrichD2WithIcons(
  d2Code: string,
  onProgress?: IconProgressCallback
): Promise<IconEnrichmentResult> {
  try {
    // ... existing code for extracting nodes ...
    
    for (const node of sortedNodes) {
      const query = node.label || node.id;
      const iconUrl = iconResults.get(query);
      
      if (iconUrl) {
        const previousCode = enrichedCode;
        
        // NEW: Analyze node context and decide shape
        const nodeContext = analyzeNodeContext(enrichedCode, node.id);
        const useImageShape = shouldUseImageShape(nodeContext);
        
        // MODIFIED: Pass shape decision to insert function
        enrichedCode = insertIconIntoNode(
          enrichedCode,
          node.id,
          iconUrl,
          useImageShape // NEW PARAMETER
        );
        
        // ... existing validation code ...
        
        iconCount++;
      } else {
        failedNodes.push(node.id);
      }
      
      // ... existing progress callback code ...
    }
    
    // ... existing return statement ...
  } catch (error) {
    return { enrichedCode: d2Code, iconCount: 0 };
  }
}
```

---

### 4. Update Node Extraction Service

**File**: `src/lib/services/d2-node-extraction.ts`

**Changes Required**:

```typescript
/**
 * Insert icon (and optionally shape: image) into a node
 * 
 * MODIFIED: Added useImageShape parameter
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @param iconUrl - The icon URL to insert
 * @param useImageShape - Whether to add shape: image (NEW)
 * @returns Modified D2 code
 */
export function insertIconIntoNode(
  d2Code: string,
  nodeId: string,
  iconUrl: string,
  useImageShape: boolean = false // NEW PARAMETER
): string {
  const lines = d2Code.split('\n');
  let nodeBlockFound = false;
  const ICON_PROPERTY_REGEX = /^\s*icon:\s*/;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    // Match node definition
    const nodeMatch = line.match(/^(\s*)([a-zA-Z_][\w\-]*):/);
    
    if (nodeMatch && nodeMatch[2] === nodeId) {
      nodeBlockFound = true;
      const indent = line.match(/^\s*/)?.[0] || '';
      const blockIndent = indent + '  ';
      
      // Check if icon already exists
      let iconLineIndex = -1;
      let shapeLineIndex = -1;
      let blockEndIndex = -1;
      let braceCount = 1;
      
      // Find the end of this block
      for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
        const blockLine = lines[j].trim();
        
        if (ICON_PROPERTY_REGEX.test(blockLine)) {
          iconLineIndex = j;
        }
        if (blockLine.startsWith('shape:')) {
          shapeLineIndex = j;
        }
        
        braceCount += (blockLine.match(/{/g) || []).length;
        braceCount -= (blockLine.match(/}/g) || []).length;
        
        if (braceCount === 0) {
          blockEndIndex = j;
          break;
        }
      }
      
      // Update existing icon or add new one
      if (iconLineIndex !== -1) {
        // Update existing icon
        lines[iconLineIndex] = `${blockIndent}icon: "${iconUrl}"`;
        
        // NEW: Add or update shape if useImageShape is true
        if (useImageShape) {
          if (shapeLineIndex !== -1) {
            lines[shapeLineIndex] = `${blockIndent}shape: image`;
          } else {
            // Insert shape after icon
            lines.splice(iconLineIndex + 1, 0, `${blockIndent}shape: image`);
          }
        }
      } else {
        // Add new icon
        const insertIndex = shapeLineIndex !== -1 ? shapeLineIndex + 1 : i + 1;
        lines.splice(insertIndex, 0, `${blockIndent}icon: "${iconUrl}"`);
        
        // NEW: Add shape: image if needed
        if (useImageShape) {
          lines.splice(insertIndex + 1, 0, `${blockIndent}shape: image`);
        }
      }
      
      break;
    }
  }
  
  // ... existing fallback code for nodes without blocks ...
  
  return lines.join('\n');
}
```

---

### 5. Enhanced NodeEditor Component

**File**: `src/components/editor/editors/NodeEditor.tsx`

**Changes Required**:

```typescript
// ADD IMPORTS at top
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ICON_SHAPE_CONFIG } from '@/lib/constants/icon-shape-config';

// MODIFY NodeEditor component
export function NodeEditor({ 
  element, 
  onChange, 
  isStructuredDiagram, 
  isSequenceDiagram, 
  diagramType 
}: NodeEditorProps) {
  const node = element.data as D2Node;
  
  // ... existing code ...
  
  // NEW: Helper to update node
  const updateNode = (updates: Partial<D2Node>) => {
    onChange({
      ...element,
      data: {
        ...node,
        ...updates
      }
    });
  };
  
  // NEW: Check if hint should be shown
  const shouldShowHint = 
    ICON_SHAPE_CONFIG.ENABLE_EDIT_HINTS &&
    node.icon && // Node has icon
    node.shape !== 'image' && // Not already using image shape
    !isStructuredDiagram && // Not in structured diagram
    !(ICON_SHAPE_CONFIG.PROTECTED_SHAPES.includes(node.shape as any)); // Not protected shape
  
  return (
    <div className="space-y-4">
      {/* NEW: Contextual Hint */}
      {shouldShowHint && (
        <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <AlertTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">
            Icon Enhancement Tip
          </AlertTitle>
          <AlertDescription className="text-sm text-blue-800 dark:text-blue-200 flex items-center justify-between">
            <span>
              Try changing shape to <strong>"image"</strong> to display this icon without a container for a cleaner look.
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 ml-2 text-blue-600 hover:text-blue-700 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-900"
              onClick={() => updateNode({ shape: 'image' })}
            >
              Apply Now
            </Button>
          </AlertDescription>
        </Alert>
      )}
      
      {/* EXISTING: Shape selector with MODIFICATIONS */}
      {(effectiveShape || isSequenceDiagram) && (
        <div className="space-y-2">
          <label htmlFor="node-shape" className="text-xs font-medium block">
            Shape
          </label>
          <Select
            value={effectiveShape || 'rectangle'}
            onValueChange={(value) => updateNode({ shape: value })}
            disabled={Boolean(isStructuredDiagram) || diagramType === 'class' || diagramType === 'erd'}
          >
            <SelectTrigger id="node-shape" className="text-sm">
              <SelectValue placeholder="Select shape" />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {D2_SHAPES.map((shape) => {
                // NEW: Check if this is the image shape with an icon
                const isImageShapeWithIcon = shape === 'image' && node.icon;
                
                return (
                  <SelectItem 
                    key={shape} 
                    value={shape} 
                    className={cn(
                      "flex items-center gap-2",
                      // NEW: Highlight image shape when node has icon
                      isImageShapeWithIcon && "bg-blue-50 dark:bg-blue-950 border-l-2 border-blue-500"
                    )}
                  >
                    <div className="flex items-center gap-2 w-full">
                      <Image
                        src={`/shapes/${shape}.svg`}
                        alt={shape}
                        width={24}
                        height={24}
                        className="w-6 h-6 object-contain bg-white rounded border border-gray-200"
                      />
                      <div className="flex flex-col items-start flex-1">
                        <div className="flex items-center gap-2">
                          <span>{shape}</span>
                          {/* NEW: Badge for recommended shape */}
                          {isImageShapeWithIcon && (
                            <Badge 
                              variant="secondary" 
                              className="text-[10px] px-1 py-0 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                            >
                              Recommended for icons
                            </Badge>
                          )}
                        </div>
                        {/* NEW: Description for image shape */}
                        {isImageShapeWithIcon && (
                          <span className="text-xs text-blue-600 dark:text-blue-400">
                            Display icon without container
                          </span>
                        )}
                      </div>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      )}
      
      {/* EXISTING: Rest of the form fields */}
      {/* ... no changes to label, style fields, etc. ... */}
    </div>
  );
}
```

---

### 6. Enhanced MultiLayeredNodeEditor Component

**File**: `src/components/editor/editors/MultiLayeredNodeEditor.tsx`

**Changes Required**: Apply the same enhancements as NodeEditor (contextual hint + enhanced shape selector).

The code changes are identical to NodeEditor, just ensure the component-specific logic is preserved.

---

## Acceptance Criteria

### Feature 1: Automatic Shape Optimization

- [ ] **AC-1.1**: When icons are enabled and added to nodes, system analyzes each node context
- [ ] **AC-1.2**: Nodes with no label automatically use `shape: image`
- [ ] **AC-1.3**: Nodes with short labels (≤3 chars) and few connections (≤1) use `shape: image`
- [ ] **AC-1.4**: Container nodes never use `shape: image` (keep boundary visible)
- [ ] **AC-1.5**: Protected shapes (circle, diamond, etc.) are never overridden
- [ ] **AC-1.6**: Existing non-rectangle shapes are never overridden
- [ ] **AC-1.7**: Shape decision completes in <5ms per node (measured via performance tests)
- [ ] **AC-1.8**: Constants in `icon-shape-config.ts` successfully control behavior

### Feature 2: Contextual Hint

- [ ] **AC-2.1**: Hint appears when NodeEditor opens for node with icon AND shape != image
- [ ] **AC-2.2**: Hint does NOT appear for nodes without icons
- [ ] **AC-2.3**: Hint does NOT appear for nodes already using `shape: image`
- [ ] **AC-2.4**: Hint does NOT appear for container nodes
- [ ] **AC-2.5**: "Apply Now" button changes shape to `image` without closing editor
- [ ] **AC-2.6**: Hint styling is subtle and non-intrusive (blue Alert component)
- [ ] **AC-2.7**: Hint can be controlled via `ENABLE_EDIT_HINTS` config flag

### Feature 3: Enhanced Shape Selector

- [ ] **AC-3.1**: `image` shape shows blue highlight when node has icon
- [ ] **AC-3.2**: `image` shape shows "Recommended for icons" badge when node has icon
- [ ] **AC-3.3**: `image` shape shows description text when node has icon
- [ ] **AC-3.4**: Visual indicators only appear when node has icon
- [ ] **AC-3.5**: Selecting `image` shape updates node immediately

### Visual Quality

- [ ] **AC-4.1**: Diagrams with logo nodes (AWS, GCP, etc.) look cleaner with standalone icons
- [ ] **AC-4.2**: Labeled nodes with multiple connections retain shape boundaries
- [ ] **AC-4.3**: No visual regressions in existing diagram rendering
- [ ] **AC-4.4**: Consistent appearance across different diagram types

### Performance

- [ ] **AC-5.1**: Shape analysis adds <5ms per node
- [ ] **AC-5.2**: No noticeable delay in icon enrichment process
- [ ] **AC-5.3**: Edit widget opens without delay
- [ ] **AC-5.4**: No memory leaks or performance degradation

---

## Testing Requirements

### Unit Tests

**File**: `src/lib/services/icon-shape-optimizer.test.ts`

```typescript
describe('shouldUseImageShape', () => {
  it('should return true for unlabeled nodes', () => {
    const context: NodeContext = {
      id: 'node1',
      hasLabel: false,
      labelLength: 0,
      isContainer: false,
      connectionCount: 1,
      currentShape: undefined,
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(true);
  });
  
  it('should return false for container nodes', () => {
    const context: NodeContext = {
      id: 'node1',
      hasLabel: true,
      labelLength: 5,
      isContainer: true,
      connectionCount: 3,
      currentShape: 'rectangle',
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(false);
  });
  
  it('should return true for short label with few connections', () => {
    const context: NodeContext = {
      id: 'node1',
      label: 'AWS',
      hasLabel: true,
      labelLength: 3,
      isContainer: false,
      connectionCount: 1,
      currentShape: 'rectangle',
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(true);
  });
  
  it('should return false for long label', () => {
    const context: NodeContext = {
      id: 'node1',
      label: 'My Service',
      hasLabel: true,
      labelLength: 10,
      isContainer: false,
      connectionCount: 1,
      currentShape: 'rectangle',
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(false);
  });
  
  it('should return false for many connections', () => {
    const context: NodeContext = {
      id: 'node1',
      label: 'DB',
      hasLabel: true,
      labelLength: 2,
      isContainer: false,
      connectionCount: 5,
      currentShape: 'rectangle',
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(false);
  });
  
  it('should not override protected shapes', () => {
    const context: NodeContext = {
      id: 'node1',
      hasLabel: false,
      labelLength: 0,
      isContainer: false,
      connectionCount: 0,
      currentShape: 'circle',
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(false);
  });
  
  it('should not override non-rectangle shapes', () => {
    const context: NodeContext = {
      id: 'node1',
      hasLabel: false,
      labelLength: 0,
      isContainer: false,
      connectionCount: 0,
      currentShape: 'hexagon',
      hasIcon: false,
    };
    expect(shouldUseImageShape(context)).toBe(false);
  });
  
  it('should respect ENABLE_SHAPE_OPTIMIZATION flag', () => {
    // Mock config to disable optimization
    jest.spyOn(require('@/lib/constants/icon-shape-config'), 'ICON_SHAPE_CONFIG', 'get')
      .mockReturnValue({ ...ICON_SHAPE_CONFIG, ENABLE_SHAPE_OPTIMIZATION: false });
    
    const context: NodeContext = {
      id: 'node1',
      hasLabel: false,
      labelLength: 0,
      isContainer: false,
      connectionCount: 0,
      currentShape: undefined,
      hasIcon: false,
    };
    
    expect(shouldUseImageShape(context)).toBe(false);
  });
});

describe('analyzeNodeContext', () => {
  it('should correctly identify unlabeled node', () => {
    const d2Code = `
      node1: {
        icon: https://example.com/icon.svg
      }
    `;
    const context = analyzeNodeContext(d2Code, 'node1');
    expect(context.hasLabel).toBe(false);
  });
  
  it('should correctly identify labeled node', () => {
    const d2Code = `
      node1: My Label {
        icon: https://example.com/icon.svg
      }
    `;
    const context = analyzeNodeContext(d2Code, 'node1');
    expect(context.hasLabel).toBe(true);
    expect(context.label).toBe('My Label');
  });
  
  it('should correctly identify container node', () => {
    const d2Code = `
      node1: {
        child1: Child Node
        child2: Another Child
      }
    `;
    const context = analyzeNodeContext(d2Code, 'node1');
    expect(context.isContainer).toBe(true);
  });
  
  it('should correctly count connections', () => {
    const d2Code = `
      node1: Node 1
      node2: Node 2
      node3: Node 3
      
      node1 -> node2
      node1 -> node3
    `;
    const context = analyzeNodeContext(d2Code, 'node1');
    expect(context.connectionCount).toBe(2);
  });
});

describe('countConnections', () => {
  it('should count outgoing connections', () => {
    const d2Code = `
      A -> B
      A -> C
      A -> D
    `;
    expect(countConnections(d2Code, 'A')).toBe(3);
  });
  
  it('should count incoming connections', () => {
    const d2Code = `
      B -> A
      C -> A
      D -> A
    `;
    expect(countConnections(d2Code, 'A')).toBe(3);
  });
  
  it('should count bidirectional connections', () => {
    const d2Code = `
      A <-> B
      C <-> A
    `;
    expect(countConnections(d2Code, 'A')).toBe(2);
  });
  
  it('should count undirected connections', () => {
    const d2Code = `
      A -- B
      A -- C
    `;
    expect(countConnections(d2Code, 'A')).toBe(2);
  });
  
  it('should handle node IDs with special characters', () => {
    const d2Code = `
      my-node -> other-node
      another_node -> my-node
    `;
    expect(countConnections(d2Code, 'my-node')).toBe(2);
  });
});
```

### Integration Tests

**File**: `src/lib/services/d2-icon-enrichment.test.ts`

```typescript
describe('enrichD2WithIcons with shape optimization', () => {
  it('should add shape: image for unlabeled nodes', async () => {
    const d2Code = `
      AWS: {
      }
      DB: {
      }
    `;
    
    // Mock icon search to return icons
    mockIconSearch('AWS', 'https://icons.example.com/aws.svg');
    mockIconSearch('DB', 'https://icons.example.com/db.svg');
    
    const result = await enrichD2WithIcons(d2Code);
    
    expect(result.enrichedCode).toContain('icon: "https://icons.example.com/aws.svg"');
    expect(result.enrichedCode).toContain('shape: image');
    expect(result.iconCount).toBe(2);
  });
  
  it('should NOT add shape: image for labeled nodes with many connections', async () => {
    const d2Code = `
      API: REST API {
      }
      DB: Database
      Client: Client App
      
      Client -> API
      API -> DB
      DB -> API
    `;
    
    mockIconSearch('API', 'https://icons.example.com/api.svg');
    
    const result = await enrichD2WithIcons(d2Code);
    
    expect(result.enrichedCode).toContain('icon: "https://icons.example.com/api.svg"');
    expect(result.enrichedCode).not.toContain('shape: image');
  });
  
  it('should add shape: image for short labels with few connections', async () => {
    const d2Code = `
      AWS: AWS {
      }
      DB: DB
      
      AWS -> DB
    `;
    
    mockIconSearch('AWS', 'https://icons.example.com/aws.svg');
    mockIconSearch('DB', 'https://icons.example.com/db.svg');
    
    const result = await enrichD2WithIcons(d2Code);
    
    // AWS has 1 connection, short label → should use image shape
    expect(result.enrichedCode).toContain('AWS: AWS {');
    expect(result.enrichedCode).toContain('shape: image');
    
    // DB has 1 connection, short label → should use image shape
    expect(result.enrichedCode).toContain('DB: DB');
    expect(result.enrichedCode).toContain('shape: image');
  });
  
  it('should NOT override existing non-rectangle shapes', async () => {
    const d2Code = `
      node1: {
        shape: circle
      }
    `;
    
    mockIconSearch('node1', 'https://icons.example.com/icon.svg');
    
    const result = await enrichD2WithIcons(d2Code);
    
    expect(result.enrichedCode).toContain('shape: circle'); // Not changed to image
    expect(result.enrichedCode).toContain('icon:');
  });
});
```

### Component Tests

**File**: `src/components/editor/editors/NodeEditor.test.tsx`

```typescript
describe('NodeEditor - Enhanced Features', () => {
  it('should show hint for node with icon and shape != image', () => {
    const node: D2Node = {
      id: 'test',
      icon: 'https://example.com/icon.svg',
      shape: 'rectangle',
      // ... other properties
    };
    
    const { getByText } = render(
      <NodeEditor 
        element={{ id: 'test', data: node }}
        onChange={jest.fn()}
        isStructuredDiagram={false}
        isSequenceDiagram={false}
      />
    );
    
    expect(getByText(/Icon Enhancement Tip/i)).toBeInTheDocument();
    expect(getByText(/Apply Now/i)).toBeInTheDocument();
  });
  
  it('should NOT show hint for node without icon', () => {
    const node: D2Node = {
      id: 'test',
      shape: 'rectangle',
      // ... other properties, NO icon
    };
    
    const { queryByText } = render(
      <NodeEditor 
        element={{ id: 'test', data: node }}
        onChange={jest.fn()}
        isStructuredDiagram={false}
        isSequenceDiagram={false}
      />
    );
    
    expect(queryByText(/Icon Enhancement Tip/i)).not.toBeInTheDocument();
  });
  
  it('should NOT show hint for node already using shape: image', () => {
    const node: D2Node = {
      id: 'test',
      icon: 'https://example.com/icon.svg',
      shape: 'image',
      // ... other properties
    };
    
    const { queryByText } = render(
      <NodeEditor 
        element={{ id: 'test', data: node }}
        onChange={jest.fn()}
        isStructuredDiagram={false}
        isSequenceDiagram={false}
      />
    );
    
    expect(queryByText(/Icon Enhancement Tip/i)).not.toBeInTheDocument();
  });
  
  it('should call onChange with shape: image when Apply Now clicked', () => {
    const node: D2Node = {
      id: 'test',
      icon: 'https://example.com/icon.svg',
      shape: 'rectangle',
    };
    
    const onChange = jest.fn();
    
    const { getByText } = render(
      <NodeEditor 
        element={{ id: 'test', data: node }}
        onChange={onChange}
        isStructuredDiagram={false}
        isSequenceDiagram={false}
      />
    );
    
    fireEvent.click(getByText(/Apply Now/i));
    
    expect(onChange).toHaveBeenCalledWith({
      id: 'test',
      data: expect.objectContaining({
        shape: 'image'
      })
    });
  });
  
  it('should highlight image shape in selector when node has icon', () => {
    const node: D2Node = {
      id: 'test',
      icon: 'https://example.com/icon.svg',
      shape: 'rectangle',
    };
    
    const { container } = render(
      <NodeEditor 
        element={{ id: 'test', data: node }}
        onChange={jest.fn()}
        isStructuredDiagram={false}
        isSequenceDiagram={false}
      />
    );
    
    // Open shape selector
    const trigger = container.querySelector('[id="node-shape"]');
    fireEvent.click(trigger!);
    
    // Check for "Recommended for icons" badge
    expect(screen.getByText(/Recommended for icons/i)).toBeInTheDocument();
  });
});
```

### Manual Testing Checklist

- [ ] **Test 1**: Create diagram with unlabeled nodes + enable icons → Nodes should use `shape: image`
- [ ] **Test 2**: Create diagram with short labels (AWS, DB, API) + few connections → Should use `shape: image`
- [ ] **Test 3**: Create diagram with long labels + many connections → Should NOT use `shape: image`
- [ ] **Test 4**: Create diagram with containers + enable icons → Containers should NOT use `shape: image`
- [ ] **Test 5**: Create node with existing circle shape + enable icons → Should keep circle shape
- [ ] **Test 6**: Click node with icon + rectangular shape → Should show hint with "Apply Now" button
- [ ] **Test 7**: Click "Apply Now" → Shape should change to `image` immediately
- [ ] **Test 8**: Open shape selector for node with icon → `image` shape should show blue highlight + badge
- [ ] **Test 9**: Change `MAX_SHORT_LABEL_LENGTH` to 5 → Nodes with 4-5 char labels should now use `shape: image`
- [ ] **Test 10**: Set `ENABLE_SHAPE_OPTIMIZATION` to false → No automatic shape changes should occur
- [ ] **Test 11**: Set `ENABLE_EDIT_HINTS` to false → Hints should not appear in NodeEditor
- [ ] **Test 12**: Test with various diagram types (architecture, flowchart, sequence) → All should work correctly
- [ ] **Test 13**: Performance test with 50+ node diagram → Should complete in reasonable time (<1s)
- [ ] **Test 14**: Visual quality check → Diagrams with logos should look cleaner

---

## Edge Cases & Error Handling

### Edge Case 1: Node with existing `shape: image`

**Scenario**: Node already has `shape: image` before icon is added

**Expected**: Don't change anything, just add icon

**Handling**: Check `currentShape` before making decision

### Edge Case 2: Nested nodes (containers)

**Scenario**: Container node with children

**Expected**: Never use `shape: image` for containers

**Handling**: `hasChildren()` function correctly identifies containers

### Edge Case 3: Node ID with special characters

**Scenario**: Node ID like `my-node-1` or `node_with_underscores`

**Expected**: Correctly match and analyze node

**Handling**: Escape regex special characters in all matching functions

### Edge Case 4: Multi-line node definitions

**Scenario**: 
```d2
node1: Very Long Label
  That Spans Multiple Lines {
  property: value
}
```

**Expected**: Correctly extract label

**Handling**: Pattern matching handles multi-line labels

### Edge Case 5: Edge definitions in node blocks

**Scenario**:
```d2
container: {
  child1 -> child2
}
```

**Expected**: Don't count internal edges for container's connection count

**Handling**: `countConnections()` only counts edges where node is directly involved

### Edge Case 6: Comments in code

**Scenario**: D2 code with comments

**Expected**: Ignore comments, don't parse them as nodes

**Handling**: Skip lines starting with `#` or `//`

### Edge Case 7: Icon URL with special characters

**Scenario**: Icon URL with query parameters or fragments

**Expected**: Correctly insert URL without breaking D2 syntax

**Handling**: Always wrap icon URLs in quotes

### Edge Case 8: Node with no opening brace

**Scenario**: `node1: Label` (no block)

**Expected**: Create block and add icon

**Handling**: Existing `insertIconIntoNode()` handles this case

### Edge Case 9: Configuration changes during runtime

**Scenario**: Developer changes config values

**Expected**: New decisions use new values

**Handling**: Config is imported directly, not cached

### Edge Case 10: Very large diagrams (100+ nodes)

**Scenario**: Performance test with many nodes

**Expected**: Complete enrichment in reasonable time

**Handling**: Heuristic decisions are O(1), overall O(n) where n = nodes

---

## Configuration & Tuning

### How to Tune Heuristics

If user feedback indicates shape decisions need adjustment:

**1. Adjust Label Length Threshold**

```typescript
// In icon-shape-config.ts

// Too many long labels getting shape: image?
MAX_SHORT_LABEL_LENGTH: 2, // Reduce from 3 to 2

// Too few nodes getting shape: image?
MAX_SHORT_LABEL_LENGTH: 4, // Increase from 3 to 4
```

**2. Adjust Connection Count Threshold**

```typescript
// In icon-shape-config.ts

// Nodes with 2 connections look fine as image?
MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 2, // Increase from 1 to 2

// Too many connected nodes using image shape?
MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 0, // Only truly isolated nodes
```

**3. Add Protected Shapes**

```typescript
// In icon-shape-config.ts

PROTECTED_SHAPES: [
  'circle',
  'diamond',
  'hexagon',
  'cloud',
  'person',
  'sql_table',
  'class',
  'parallelogram', // ADD NEW PROTECTED SHAPE
] as const,
```

**4. Disable Feature Temporarily**

```typescript
// In icon-shape-config.ts

ENABLE_SHAPE_OPTIMIZATION: false, // Disable globally
ENABLE_EDIT_HINTS: false, // Disable just the hints
```

### Monitoring Recommendations

Track these metrics to inform tuning:

1. **Shape Decision Distribution**
   - % of nodes using `shape: image`
   - % of unlabeled nodes
   - % of short-label nodes

2. **User Override Rate**
   - How often users manually change from `image` to other shape
   - How often users manually change to `image` from other shape

3. **Edit Widget Usage**
   - "Apply Now" button click rate
   - Time spent in NodeEditor after hint shown

4. **Visual Quality Feedback**
   - User satisfaction surveys
   - Support ticket analysis
   - User comments

---

## Deployment & Rollout

### Feature Flags

Use environment variables or feature flag service:

```typescript
// .env.local or .env.production

# Enable shape optimization
NEXT_PUBLIC_ENABLE_SHAPE_OPTIMIZATION=true

# Enable edit widget enhancements
NEXT_PUBLIC_ENABLE_EDIT_HINTS=true
```

Then in `icon-shape-config.ts`:

```typescript
export const ICON_SHAPE_CONFIG = {
  ENABLE_SHAPE_OPTIMIZATION: 
    process.env.NEXT_PUBLIC_ENABLE_SHAPE_OPTIMIZATION === 'true',
  
  ENABLE_EDIT_HINTS: 
    process.env.NEXT_PUBLIC_ENABLE_EDIT_HINTS === 'true',
  
  // ... other config
} as const;
```

### Rollout Plan

**Stage 1: Internal Testing (Week 1)**
- Enable for development environment only
- Test team validates functionality
- Collect initial feedback

**Stage 2: Beta Users (Week 2)**
- Enable for 10% of users via feature flag
- Monitor metrics closely
- Collect user feedback

**Stage 3: Gradual Rollout (Week 3)**
- 25% → 50% → 75% → 100%
- Monitor performance and errors at each stage
- Adjust config if needed

**Stage 4: Full Rollout (Week 4)**
- Enable for all users
- Continue monitoring
- Iterate based on feedback

### Rollback Plan

If issues arise:

1. **Quick Disable**: Set `ENABLE_SHAPE_OPTIMIZATION=false` in config
2. **Partial Rollback**: Reduce feature flag percentage
3. **Full Rollback**: Revert code changes (keep tests for future)

---

## Dependencies

### Required Dependencies

All dependencies are already available:

- ✅ React components (Alert, Badge, Button, Select)
- ✅ shadcn/ui component library
- ✅ lucide-react icons
- ✅ Existing icon search service
- ✅ Existing D2 parsing utilities

### No New Dependencies Required

This implementation uses only existing tools and libraries.

---

## Timeline

### Development Estimates

| Task | Effort | Notes |
|------|--------|-------|
| **Config File** | 1 hour | Create constants file |
| **Shape Optimizer Service** | 4 hours | Core logic + helpers |
| **Update Icon Enrichment** | 2 hours | Integration + testing |
| **Update Node Extraction** | 2 hours | Add shape parameter |
| **Enhanced NodeEditor** | 3 hours | Hint + selector enhancements |
| **Enhanced MultiLayeredNodeEditor** | 2 hours | Apply same enhancements |
| **Unit Tests** | 4 hours | Comprehensive test coverage |
| **Integration Tests** | 3 hours | End-to-end testing |
| **Component Tests** | 2 hours | UI component testing |
| **Manual Testing** | 2 hours | QA + edge cases |
| **Documentation** | 1 hour | Update docs |
| **Code Review & Fixes** | 2 hours | Address feedback |

**Total**: ~28 hours (~3.5 days)

### Sprint Planning

**Sprint 1 (Week 1)**:
- Days 1-2: Core logic (config + optimizer + integration)
- Days 3-4: UI enhancements (NodeEditor + selector)
- Day 5: Testing + fixes

**Sprint 2 (Week 2)**:
- Days 1-2: Beta deployment + monitoring
- Days 3-5: Feedback iteration + tuning

---

## Success Metrics

### Quantitative Metrics

| Metric | Baseline | Target | Measurement |
|--------|----------|--------|-------------|
| Shape appropriateness | N/A | >85% | Manual review of 100 diagrams |
| Manual override rate | N/A | <20% | Track shape changes in NodeEditor |
| Performance impact | 0ms | <5ms/node | Performance profiling |
| Edit widget usage | Baseline | +30% | Analytics tracking |
| User satisfaction | Baseline | +20% | User surveys |

### Qualitative Metrics

- Improved visual quality of diagrams with logos/services
- Positive user feedback on automatic optimization
- Reduced support tickets about icon display
- Increased discovery of shape customization feature

---

## Risks & Mitigation

### Risk 1: Heuristics Not Accurate Enough

**Impact**: Users frequently need to manually override shape decisions

**Probability**: Medium

**Mitigation**:
- Start with conservative rules
- Make thresholds easily configurable
- Monitor override rates closely
- Iterate quickly based on feedback

### Risk 2: Performance Impact

**Impact**: Slow icon enrichment for large diagrams

**Probability**: Low

**Mitigation**:
- Heuristic logic is O(1) per node
- No API calls or heavy computation
- Performance tests with large diagrams
- Optimize if needed

### Risk 3: Visual Regressions

**Impact**: Existing diagrams look worse after update

**Probability**: Low

**Mitigation**:
- Only affect nodes with icons
- Don't override existing shapes
- Comprehensive testing
- Feature flag for quick disable

### Risk 4: User Confusion

**Impact**: Users don't understand why shapes changed

**Probability**: Medium

**Mitigation**:
- Clear hint messages in NodeEditor
- Visual indicators in shape selector
- Help documentation
- Support team training

---

## Support & Documentation

### User Documentation

Create/update these documents:

1. **Feature Guide**: "Icon Shape Optimization"
   - Explain automatic optimization
   - Show before/after examples
   - How to customize via NodeEditor

2. **FAQ Section**:
   - "Why did my node shape change?"
   - "How do I change it back?"
   - "Can I disable automatic optimization?"

3. **Release Notes**:
   - Announce new feature
   - Highlight benefits
   - Link to detailed guide

### Developer Documentation

Update these documents:

1. **Architecture Docs**: Add section on shape optimization
2. **API Docs**: Document new functions and interfaces
3. **Testing Guide**: Explain how to test shape logic
4. **Configuration Guide**: How to tune thresholds

---

## Appendix

### A. Example D2 Code Transformations

**Before (Current Behavior)**:
```d2
AWS: AWS Cloud {
  icon: https://icons.terrastruct.com/aws.svg
}

Database: PostgreSQL {
  icon: https://icons.terrastruct.com/db.svg
}

API: REST API Server {
  icon: https://icons.terrastruct.com/api.svg
}

AWS -> Database
Database -> API
```

**After (With Shape Optimization)**:
```d2
AWS: AWS Cloud {
  icon: https://icons.terrastruct.com/aws.svg
  shape: image  # ← ADDED (unlabeled node)
}

Database: PostgreSQL {
  icon: https://icons.terrastruct.com/db.svg
  # NO shape: image (labeled, has connections)
}

API: REST API Server {
  icon: https://icons.terrastruct.com/api.svg
  # NO shape: image (long label)
}

AWS -> Database
Database -> API
```

### B. Configuration Examples

**Conservative (Strict)**:
```typescript
MAX_SHORT_LABEL_LENGTH: 2,
MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 0,
```
Result: Very few nodes use `shape: image`, only truly standalone icons

**Moderate (Recommended)**:
```typescript
MAX_SHORT_LABEL_LENGTH: 3,
MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 1,
```
Result: Balanced optimization, most logo-like nodes get `shape: image`

**Aggressive**:
```typescript
MAX_SHORT_LABEL_LENGTH: 5,
MAX_CONNECTIONS_FOR_IMAGE_SHAPE: 2,
```
Result: Many nodes use `shape: image`, may need more manual adjustment

### C. Testing Data

**Test Diagrams**:

1. **Cloud Architecture** (AWS, GCP, Azure nodes)
2. **Database Diagram** (DB, Cache, Queue nodes)
3. **API Flow** (Client, API, Service nodes)
4. **Microservices** (Many services with connections)
5. **Simple Flowchart** (Generic shapes, few connections)

Each test diagram should be validated for visual quality before and after.

---

## Glossary

- **Shape Optimization**: Process of deciding if `shape: image` should be used
- **Heuristic**: Rule-based decision logic (no AI/ML)
- **Container Node**: Node that has children (nested nodes)
- **Standalone Icon**: Icon displayed without shape boundary (`shape: image`)
- **Icon Overlay**: Icon displayed inside a shape boundary (default)
- **Protected Shape**: Shape that should never be automatically overridden
- **NodeEditor**: UI component for editing node properties
- **D2**: Diagram-as-Code language used by AI Diagram Maker

---

## Approval & Sign-off

**Product Owner**: _______________ Date: ___________

**Engineering Lead**: _______________ Date: ___________

**QA Lead**: _______________ Date: ___________

---

**Document Version**: 1.0  
**Last Updated**: February 9, 2026  
**Next Review**: February 16, 2026  
**Status**: ✅ Ready for Development
