# UX Recommendation: Icon Shape Enhancement

**Date**: February 9, 2026  
**Status**: Recommendation  
**Author**: UX Analysis

---

## Executive Summary

This document provides UX recommendations for enhancing the icon feature in AI Diagram Maker to support both icon overlays (`icon: <url>`) and standalone icon shapes (`shape: image`). The recommendation focuses on progressive enhancement with contextual guidance, avoiding the complexity of three-state toggle buttons.

**Key Recommendation**: Implement AI-driven shape intelligence combined with enhanced edit widget hints to provide smart defaults while maintaining user control.

---

## Current State Analysis

### Existing Implementation

- **Sparkles button** in chat interface toggles icon addition on/off
- Icons are added as `icon: <url>` property to D2 nodes
- **NodeEditor** component allows manual shape changes (including `image` shape)
- Setting `shape: image` creates standalone icons without containers

### User Experience Gap

Users are unlikely to discover that:
1. `shape: image` can enhance icon display
2. When to use icon overlay vs. standalone icon
3. The NodeEditor can be used for this optimization

### Current Discovery Flow

```
User enables icons → Icons added to nodes → User satisfied or confused
                                          ↓
                              [Hidden: Edit widget can optimize]
```

---

## D2 Icon Behavior Reference

### Icon Overlay (Current Default)

```d2
Server: {
  shape: rectangle
  icon: https://icons.terrastruct.com/tech/server.svg
  style.fill: "#e1f5fe"
}
```

**Result**: Icon displayed inside the rectangular shape container

### Standalone Icon (Enhanced)

```d2
Server: {
  shape: image
  icon: https://icons.terrastruct.com/tech/server.svg
}
```

**Result**: Icon displayed without container, cleaner appearance

**Reference**: [D2 Icons Documentation](https://d2lang.com/tour/icons/)

---

## UX Recommendations

### Solution 1: AI-Driven Shape Intelligence ⭐ **PRIMARY RECOMMENDATION**

Let the AI make smart decisions about when to use `shape: image` automatically.

#### How It Works

1. Keep the existing single toggle button (Sparkles icon)
2. When icons are enabled, the enrichment service analyzes each node
3. AI decides intelligently:
   - **Add `icon` only** - for labeled nodes, containers, or nodes with connections
   - **Add `icon` + `shape: image`** - for single-purpose nodes, technology logos, minimal labels

#### Decision Logic

```typescript
// In d2-icon-enrichment.ts
interface NodeContext {
  hasLabel: boolean;
  isContainer: boolean;
  connectionCount: number;
  currentShape?: string;
  labelLength?: number;
}

function shouldUseImageShape(node: NodeContext, iconType: string): boolean {
  // Use shape:image when:
  // 1. Node has no explicit label or very short label (≤3 chars)
  // 2. Node has minimal connections (0-1)
  // 3. Icon represents a technology/service logo
  // 4. Node is not a container
  
  return (
    (!node.hasLabel || (node.labelLength && node.labelLength <= 3)) &&
    node.connectionCount <= 1 &&
    !node.isContainer &&
    !node.currentShape // Don't override existing shapes
  );
}
```

#### Implementation Details

**File**: `src/lib/services/d2-icon-enrichment.ts`

```typescript
/**
 * Enhanced icon enrichment with smart shape decisions
 */
export async function enrichD2WithIcons(
  d2Code: string,
  onProgress?: IconProgressCallback
): Promise<IconEnrichmentResult> {
  // ... existing code ...
  
  for (const node of sortedNodes) {
    const query = node.label || node.id;
    const iconUrl = iconResults.get(query);
    
    if (iconUrl) {
      const nodeContext = analyzeNodeContext(enrichedCode, node.id);
      const useImageShape = shouldUseImageShape(nodeContext, iconUrl);
      
      enrichedCode = insertIconIntoNode(
        enrichedCode, 
        node.id, 
        iconUrl,
        useImageShape // NEW: Pass shape decision
      );
      
      iconCount++;
    }
    
    // ... rest of code ...
  }
}

/**
 * Analyze node context to make shape decisions
 */
function analyzeNodeContext(d2Code: string, nodeId: string): NodeContext {
  const node = extractNodeInfo(d2Code, nodeId);
  
  return {
    hasLabel: !!node.label && node.label !== nodeId,
    isContainer: hasChildren(d2Code, nodeId),
    connectionCount: countConnections(d2Code, nodeId),
    currentShape: node.shape,
    labelLength: node.label?.length || 0,
  };
}
```

**File**: `src/lib/services/d2-node-extraction.ts`

```typescript
/**
 * Enhanced insertIconIntoNode with shape support
 */
export function insertIconIntoNode(
  d2Code: string,
  nodeId: string,
  iconUrl: string,
  useImageShape: boolean = false // NEW parameter
): string {
  const lines = d2Code.split('\n');
  
  // ... existing node finding logic ...
  
  if (iconLineIndex !== -1) {
    // Update existing icon
    lines[iconLineIndex] = `${blockIndent}icon: "${iconUrl}"`;
    
    // Add or update shape if needed
    if (useImageShape) {
      if (shapeLineIndex !== -1) {
        lines[shapeLineIndex] = `${blockIndent}shape: image`;
      } else {
        lines.splice(iconLineIndex + 1, 0, `${blockIndent}shape: image`);
      }
    }
  } else {
    // Add new icon
    const insertIndex = shapeLineIndex !== -1 ? shapeLineIndex + 1 : i + 1;
    lines.splice(insertIndex, 0, `${blockIndent}icon: "${iconUrl}"`);
    
    if (useImageShape) {
      lines.splice(insertIndex + 1, 0, `${blockIndent}shape: image`);
    }
  }
  
  return lines.join('\n');
}
```

#### Benefits

- ✅ No UI changes required - users see immediate value
- ✅ AI handles complexity - smart defaults based on context
- ✅ Zero learning curve - works intuitively
- ✅ Maintains current simple mental model
- ✅ Can be refined based on user feedback
- ✅ Diagrams automatically look more polished

#### Limitations

- Users can't explicitly choose beforehand - but they can edit afterward
- Requires good heuristics - may need iteration based on feedback
- Need to handle edge cases carefully

---

### Solution 2: Enhanced Edit Widget with Visual Preview 🎯 **SECONDARY - DISCOVERY AID**

Improve the existing NodeEditor to help users discover and understand the `shape: image` option.

#### Enhancement 1: Contextual Hint

When a user opens the NodeEditor for a node that has an icon, show a helpful hint:

**File**: `src/components/editor/editors/NodeEditor.tsx`

```tsx
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Lightbulb } from 'lucide-react';

export function NodeEditor({ element, onChange, isStructuredDiagram, isSequenceDiagram, diagramType }: NodeEditorProps) {
  const node = element.data as D2Node;
  
  // ... existing code ...
  
  return (
    <div className="space-y-4">
      {/* NEW: Contextual hint for nodes with icons */}
      {node.icon && node.shape !== 'image' && (
        <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
          <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <AlertTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">
            Icon Enhancement Tip
          </AlertTitle>
          <AlertDescription className="text-sm text-blue-800 dark:text-blue-200">
            Try changing shape to <strong>"image"</strong> to display this icon without a container for a cleaner look.
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 ml-2"
              onClick={() => updateNode({ shape: 'image' })}
            >
              Apply Now
            </Button>
          </AlertDescription>
        </Alert>
      )}
      
      {/* Rest of existing NodeEditor code */}
    </div>
  );
}
```

#### Enhancement 2: Enhanced Shape Selector

Add visual indicators in the shape dropdown when "image" is particularly relevant:

**File**: `src/components/editor/editors/NodeEditor.tsx`

```tsx
<SelectContent className="max-h-[300px]">
  {D2_SHAPES.map((shape) => (
    <SelectItem 
      key={shape} 
      value={shape} 
      className={cn(
        "flex items-center gap-2",
        shape === 'image' && node.icon && "bg-blue-50 dark:bg-blue-950"
      )}
    >
      <Image
        src={`/shapes/${shape}.svg`}
        alt={shape}
        width={24}
        height={24}
        className="w-6 h-6 object-contain bg-white rounded border border-gray-200"
      />
      <div className="flex flex-col items-start">
        <span>{shape}</span>
        {shape === 'image' && node.icon && (
          <span className="text-xs text-blue-600 dark:text-blue-400">
            ✨ Recommended for icons
          </span>
        )}
      </div>
    </SelectItem>
  ))}
</SelectContent>
```

#### Benefits

- ✅ Leverages existing UI - no new patterns
- ✅ Contextual education - users learn by doing
- ✅ Non-intrusive - only shows when relevant
- ✅ Clear visual feedback
- ✅ Quick action button for one-click application

#### UI Components Needed

- Alert component from shadcn/ui (already available)
- Lightbulb icon from lucide-react
- Enhanced SelectItem styling

---

### Solution 3: Smart Toggle with Tooltip 💡 **ALTERNATIVE**

If you prefer more explicit user control, enhance the current Sparkles button with richer information.

#### Enhanced Tooltip

**File**: `src/components/chat/ModernChatInput.tsx`

```tsx
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Info } from 'lucide-react';

// Current button
<Button
  type="button"
  variant={iconsEnabled ? "default" : "ghost"}
  size="sm"
  onClick={() => onIconsToggle(!iconsEnabled)}
  disabled={!hasCredits}
  className={cn(
    "h-8 w-8 p-0 rounded-full transition-all duration-200",
    "hover:bg-muted/80 hover:scale-105",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    iconsEnabled && "bg-primary/10 hover:bg-primary/20"
  )}
  title={iconsEnabled 
    ? "Icons enabled (AI optimizes icon placement)" 
    : "Add smart icons to diagram nodes"
  }
>
  <Sparkles className={cn(
    "w-4 h-4",
    iconsEnabled && "text-primary"
  )} />
</Button>

{/* NEW: Info button with detailed explanation */}
<Popover>
  <PopoverTrigger asChild>
    <Button 
      variant="ghost" 
      size="sm" 
      className="h-6 w-6 p-0 -ml-1"
      title="Learn about icon mode"
    >
      <Info className="h-3 w-3 text-muted-foreground" />
    </Button>
  </PopoverTrigger>
  <PopoverContent className="w-80">
    <div className="space-y-3">
      <div>
        <h4 className="font-medium text-sm mb-1">How Icon Mode Works</h4>
        <p className="text-sm text-muted-foreground">
          When enabled, AI automatically:
        </p>
      </div>
      <ul className="text-sm text-muted-foreground space-y-1.5">
        <li className="flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>Adds relevant icons to diagram nodes</span>
        </li>
        <li className="flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>Optimizes icon display based on context</span>
        </li>
        <li className="flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>Uses standalone icons for cleaner appearance when appropriate</span>
        </li>
      </ul>
      <Separator />
      <p className="text-sm text-muted-foreground">
        <strong>Tip:</strong> Click any node to customize its shape and appearance.
      </p>
    </div>
  </PopoverContent>
</Popover>
```

#### Benefits

- ✅ Educates users without changing core UX
- ✅ Optional - users can ignore if not interested
- ✅ Builds confidence in AI decisions
- ✅ Points users to manual editing option

---

### Solution 4: Post-Generation Suggestion 📢 **PROACTIVE GUIDANCE**

After a diagram is generated with icons, show actionable feedback.

#### Implementation

**File**: `src/hooks/useChatInterface.ts` or `src/components/DiagramChatPage.tsx`

```tsx
import { useToast } from '@/hooks/use-toast';

// After icon enrichment completes
useEffect(() => {
  if (iconEnrichmentResult && iconEnrichmentResult.iconCount > 0) {
    const optimizableNodes = identifyOptimizableNodes(d2Code);
    
    if (optimizableNodes.length > 0) {
      toast({
        title: `✨ Added ${iconEnrichmentResult.iconCount} icons`,
        description: `${optimizableNodes.length} nodes could be enhanced. Click any node to customize.`,
        action: (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              // Highlight optimizable nodes in the diagram
              highlightNodes(optimizableNodes);
            }}
          >
            Show me
          </Button>
        ),
        duration: 8000, // Longer duration for actionable toasts
      });
    } else {
      toast({
        title: `✨ Added ${iconEnrichmentResult.iconCount} icons`,
        description: "Your diagram has been optimized automatically.",
        duration: 4000,
      });
    }
  }
}, [iconEnrichmentResult]);
```

#### Benefits

- ✅ Proactive user education
- ✅ Celebrates success (icon addition)
- ✅ Offers next steps when relevant
- ✅ Non-blocking notification

---

## Recommended Implementation Strategy

### Primary Recommendation: Solution 1 + Solution 2

**Why this combination:**

1. **Solution 1** handles 90% of cases automatically - users get great results without thinking
2. **Solution 2** empowers the remaining 10% who want customization
3. Together they create a **progressive disclosure** pattern - simple by default, powerful when needed
4. No new UI controls needed in the main interface - keeps it clean
5. Educational component helps users learn gradually

### User Journey

```
┌─────────────────────────────────────────────────────┐
│ 1. User enables icons (Sparkles button)            │
└─────────────────┬───────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│ 2. AI generates diagram with smart icon placement  │
│    - Overlays for labeled/connected nodes          │
│    - Standalone for simple icon nodes              │
└─────────────────┬───────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────┐
│ 3. Result satisfactory?                             │
├─────────────────┬───────────────┬───────────────────┤
│       YES       │               │        NO         │
│                 │               │                   │
│   ┌─────────┐   │               │   ┌───────────┐   │
│   │  Done   │   │               │   │ User edits│   │
│   │ (Zero   │   │               │   │   node    │   │
│   │ effort) │   │               │   └─────┬─────┘   │
│   └─────────┘   │               │         │         │
└─────────────────┘               │         ▼         │
                                  │ ┌─────────────┐   │
                                  │ │ Edit panel  │   │
                                  │ │ shows hint  │   │
                                  │ │ + options   │   │
                                  │ └─────┬───────┘   │
                                  │       │           │
                                  │       ▼           │
                                  │ ┌─────────────┐   │
                                  │ │ User learns │   │
                                  │ │ for future  │   │
                                  │ └─────────────┘   │
                                  └───────────────────┘
```

---

## Why NOT Three-State Toggle Button

The initial idea of a three-state button (icon on shape / icon as shape / no icon) has significant UX issues:

### Problems with Three-State Approach

❌ **Cognitive Load**
- Users need to understand the difference before making a choice
- Requires mental model of D2 shape system
- Decision must be made upfront without context

❌ **Decision Paralysis**
- Forces choice at diagram creation time
- User doesn't know which option is better yet
- May lead to analysis paralysis

❌ **Not Progressive**
- All complexity exposed at once
- Violates progressive disclosure principles
- No graceful learning curve

❌ **Limited Flexibility**
- Can't mix both types in same diagram
- One global setting for all nodes
- Reduces diagram quality

❌ **Poor Mobile UX**
- Three-state controls are hard on small screens
- Radio buttons or segmented controls take more space
- Clutters the interface

❌ **Educational Burden**
- Requires documentation/tooltips
- Users need to understand technical difference
- Higher support burden

### Comparison Table

| Aspect | Three-State Toggle | AI-Driven Approach |
|--------|-------------------|-------------------|
| **Complexity** | High | Low |
| **User Decision** | Required upfront | Deferred to AI |
| **Learning Curve** | Steep | Gentle |
| **Flexibility** | Limited (one mode) | High (per-node) |
| **Mobile UX** | Poor | Excellent |
| **Results Quality** | Depends on user knowledge | Consistently good |
| **Development** | Moderate | Moderate |

---

## Implementation Phases

### Phase 1: AI Intelligence (Week 1) ⭐ **HIGH PRIORITY**

**Goal**: Implement smart shape decisions in icon enrichment

**Files to Modify**:
- `src/lib/services/d2-icon-enrichment.ts`
- `src/lib/services/d2-node-extraction.ts`

**Tasks**:
1. Add `analyzeNodeContext()` function
2. Add `shouldUseImageShape()` decision logic
3. Update `insertIconIntoNode()` to accept shape parameter
4. Add helper functions:
   - `hasChildren()` - detect container nodes
   - `countConnections()` - count edges for node
   - `extractNodeInfo()` - get node metadata
5. Write unit tests for decision logic
6. Test with various diagram types

**Success Criteria**:
- Icons automatically use appropriate shapes
- No regression in existing functionality
- Diagrams look more polished

---

### Phase 2: Edit Widget Enhancement (Week 2) 🎯 **MEDIUM PRIORITY**

**Goal**: Add contextual hints and visual feedback

**Files to Modify**:
- `src/components/editor/editors/NodeEditor.tsx`
- `src/components/editor/editors/MultiLayeredNodeEditor.tsx` (if needed)

**Tasks**:
1. Add Alert component for icon optimization hint
2. Add "Apply Now" quick action button
3. Enhance shape selector with visual indicators
4. Add conditional styling for 'image' shape
5. Test with different node configurations

**Success Criteria**:
- Users see helpful hints when relevant
- One-click optimization available
- Non-intrusive, contextual guidance

---

### Phase 3: Enhanced Tooltips (Week 2) 💡 **LOW PRIORITY**

**Goal**: Educate users about icon mode

**Files to Modify**:
- `src/components/chat/ModernChatInput.tsx`

**Tasks**:
1. Add Popover component with detailed explanation
2. Update button tooltip text
3. Add Info icon button
4. Design clear, concise copy
5. Test on mobile devices

**Success Criteria**:
- Users understand icon mode better
- Reduced confusion/support requests
- Works well on all screen sizes

---

### Phase 4: Post-Generation Feedback (Optional) 📢 **NICE-TO-HAVE**

**Goal**: Provide actionable suggestions after generation

**Files to Modify**:
- `src/hooks/useChatInterface.ts` or
- `src/components/DiagramChatPage.tsx`

**Tasks**:
1. Implement `identifyOptimizableNodes()` function
2. Add toast notification after enrichment
3. Implement node highlighting feature (optional)
4. Add analytics tracking
5. A/B test effectiveness

**Success Criteria**:
- Users discover manual editing options
- Increased engagement with edit features
- Positive user feedback

---

## Technical Considerations

### Performance Impact

**AI Decision Logic**:
- Time per node: ~1-5ms
- Average diagram (12 nodes): ~12-60ms total
- Negligible impact on user experience

**Edit Widget Enhancements**:
- Conditional rendering: no performance impact
- Alert component: lightweight
- No additional API calls required

### Compatibility

**D2 Version Compatibility**:
- `shape: image` is native D2 feature
- No compatibility issues with exports
- Works with all D2 themes

**Browser Compatibility**:
- All modern browsers supported
- No special polyfills needed
- Responsive design maintained

### Testing Strategy

**Unit Tests**:
```typescript
// Test AI decision logic
describe('shouldUseImageShape', () => {
  it('should return true for unlabeled nodes', () => {
    const context = { hasLabel: false, isContainer: false, connectionCount: 1 };
    expect(shouldUseImageShape(context, 'icon-url')).toBe(true);
  });
  
  it('should return false for container nodes', () => {
    const context = { hasLabel: true, isContainer: true, connectionCount: 5 };
    expect(shouldUseImageShape(context, 'icon-url')).toBe(false);
  });
  
  it('should return true for nodes with short labels', () => {
    const context = { hasLabel: true, labelLength: 2, isContainer: false, connectionCount: 0 };
    expect(shouldUseImageShape(context, 'icon-url')).toBe(true);
  });
});
```

**Integration Tests**:
- Test with various diagram types (flowchart, architecture, sequence)
- Verify shape decisions match expectations
- Ensure no edge corruption
- Test edit widget hints appear correctly

**Manual Testing**:
- Create diagrams with mixed node types
- Verify visual appearance
- Test on mobile devices
- Export to SVG/PNG/Draw.io

---

## Success Metrics

### Key Performance Indicators

**User Engagement**:
- Icon feature adoption rate
- Edit widget usage after implementation
- Time spent on manual adjustments (should decrease)

**Quality Metrics**:
- User satisfaction scores
- Support tickets related to icons (should decrease)
- Manual shape changes per diagram (should decrease)

**Technical Metrics**:
- Icon enrichment success rate
- Performance impact (< 100ms added latency)
- Error rate (< 1%)

### Target Goals

| Metric | Current | Target (3 months) |
|--------|---------|-------------------|
| Icon adoption | 15% | 40% |
| Manual shape edits | High | 50% reduction |
| User satisfaction | Baseline | +20% |
| Support tickets | Baseline | -30% |

---

## Future Enhancements

### Potential Future Features

1. **User Preference Learning**
   - Track user's shape change patterns
   - Personalize AI decisions over time
   - Respect user's style preferences

2. **Bulk Shape Optimization**
   - "Optimize all icons" button
   - Apply AI decisions to existing diagrams
   - Preview before/after

3. **Shape Templates**
   - Save preferred shape patterns
   - Apply templates to new diagrams
   - Share templates with team

4. **Visual Diff Preview**
   - Show before/after when hovering "image" shape
   - Live preview in edit panel
   - Compare different shape options

---

## References

- [D2 Icons Documentation](https://d2lang.com/tour/icons/)
- [Icon Integration Design](./icon-integration-design.md)
- [Icon Sizing Implementation](./icon-sizing-implementation.md)
- [Current Icon Enrichment Service](../src/lib/services/d2-icon-enrichment.ts)
- [Node Editor Component](../src/components/editor/editors/NodeEditor.tsx)

---

## Appendix: Code Snippets

### Complete NodeContext Interface

```typescript
interface NodeContext {
  // Identity
  id: string;
  label?: string;
  
  // Structure
  hasLabel: boolean;
  labelLength: number;
  isContainer: boolean;
  hasChildren: boolean;
  childCount: number;
  
  // Connections
  connectionCount: number;
  incomingEdges: number;
  outgoingEdges: number;
  
  // Current state
  currentShape?: string;
  hasIcon: boolean;
  iconUrl?: string;
  
  // Diagram context
  diagramType?: string;
  nestingLevel: number;
}
```

### Complete Decision Function

```typescript
function shouldUseImageShape(node: NodeContext, iconUrl: string): boolean {
  // Never override existing shapes (except default rectangle)
  if (node.currentShape && node.currentShape !== 'rectangle') {
    return false;
  }
  
  // Don't use image shape for containers
  if (node.isContainer || node.hasChildren) {
    return false;
  }
  
  // Use image shape for unlabeled nodes
  if (!node.hasLabel) {
    return true;
  }
  
  // Use image shape for very short labels (likely acronyms)
  if (node.labelLength <= 3) {
    return true;
  }
  
  // Use image shape for isolated nodes (0-1 connections)
  if (node.connectionCount <= 1) {
    return true;
  }
  
  // Use image shape for technology icons (heuristic: check icon URL)
  const isTechIcon = /tech|aws|azure|gcp|logo/i.test(iconUrl);
  if (isTechIcon && node.connectionCount <= 2) {
    return true;
  }
  
  // Default: use icon overlay (don't change to image shape)
  return false;
}
```

---

**Last Updated**: February 9, 2026  
**Next Review**: March 9, 2026  
**Status**: Ready for Implementation
