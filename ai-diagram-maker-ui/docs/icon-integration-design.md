# Icon Integration Design

**Date:** February 4, 2026  
**Status:** Design Phase  
**Decision:** User-Configurable with Streaming Enrichment

---

## Executive Summary

This document outlines the design and implementation strategy for integrating icon support into D2 diagrams using the semantic icon search API at `https://icons.aidiagrammaker.com/api/icons/search`.

**Key Recommendations:**

1. **User-Configurable Toggle**: Icons should be opt-in via a toggle button in the chat interface (default: OFF)
2. **Streaming Enrichment**: Add icons post-generation via streaming enrichment, not during initial LLM generation
3. **Progressive Enhancement**: Diagrams work perfectly without icons; icons enhance when enabled
4. **Phased Rollout**: 4-phase implementation over 3 weeks

**Benefits:**
- No latency impact when icons disabled
- Clean separation of concerns (LLM focuses on structure)
- Graceful degradation if icon service fails
- Leverages existing streaming architecture

---

## Current Architecture Analysis

### Streaming Flow

The current system streams D2 code from the LLM with sophisticated partial rendering:

1. **LLM Streaming** (`useChatInterface.ts`):
   - D2 code streams via Vercel AI SDK `useChat` hook
   - Partial code extracted line-by-line using `extractStreamingD2Code`
   - Code completeness checked with `isD2CodeComplete`
   - Complete code triggers debounced compilation

2. **Compilation Pipeline** (`useD2CodeProcessor.ts`):
   - Client-side compilation using `@terrastruct/d2` package
   - Debounced compilation (300ms) for streaming optimization
   - Automatic error recovery with max 3 retries
   - Progressive SVG rendering

3. **Parser Capabilities** (`d2-parser/`):
   - Full D2 code parsing with node/edge extraction
   - Label and ID extraction from nodes
   - Support for complex nested structures
   - Diagram type detection

### Configuration Patterns

Current configuration is environment-variable based:
- No existing UI toggles for generation options
- Chat interface has minimal buttons (file upload, code upload)
- Settings stored in localStorage for persistence
- Feature flags controlled via env vars

---

## Question 1: Automatic vs User-Configurable Icons

### Recommendation: **User-Configurable with Smart Defaults**

### Latency Impact Analysis

**If Icons Are Automatic (Always On):**

```
Typical Diagram Scenario:
- 5-20 nodes per diagram (average: 12 nodes)
- Icon search API latency: ~50-200ms per call
- Sequential API calls: 12 × 150ms = 1,800ms (1.8 seconds)
- Parallel API calls (Promise.all): ~200-400ms

Total Added Latency: 200-400ms (parallel) or 1-4s (sequential)
```

**User Experience Impact:**
- Current experience: Diagram renders in ~500-1200ms
- With automatic icons: 700-1600ms (parallel) or 1.5-5.2s (sequential)
- **Perceived delay**: Users expect instant results; 2-5s feels slow

**Additional Considerations:**

1. **API Load & Costs:**
   - Unpredictable API request volume
   - Higher costs if icon service is metered
   - Risk of rate limiting

2. **Not All Diagrams Need Icons:**
   - Flowcharts: Minimal icon benefit
   - ERDs: Database icons not always relevant
   - Sequence diagrams: Icons add clutter
   - System architecture: HIGH icon value ✅

3. **User Control:**
   - Some users prefer minimal, clean diagrams
   - Professional contexts may avoid decorative elements
   - User preference should be respected

### UX Design: Toggle Button

**Location:** Chat input area, alongside existing buttons (Paperclip, Code2)

**Visual Design:**
```
┌────────────────────────────────────────┐
│  [📎] [</>] [✨]            [Send]    │
│   ↑     ↑     ↑                        │
│  File  Code  Icons                     │
└────────────────────────────────────────┘

States:
- OFF (default): Ghost button, gray icon
- ON (enabled): Primary color, filled icon
- ACTIVE: "Adding icons..." badge with spinner
```

**Behavior:**
- Toggle persists per-session (localStorage key: `iconsEnabled`)
- Tooltip: "Add icons to diagram shapes"
- Default: OFF (user must opt-in initially)
- No icons added if toggle is OFF

**Future Enhancement:**
- Smart defaults based on diagram type detection
- Auto-enable for "system_architecture" diagrams
- Remember user preference per workspace

---

## Question 2: Initial Generation vs Streaming Enrichment

### Recommendation: **Streaming Enrichment (Post-Processing)**

### Comparison Matrix

| Aspect | Initial Generation | Streaming Enrichment |
|--------|-------------------|---------------------|
| **LLM Prompt Complexity** | High (must instruct on icons) | Low (structure only) |
| **Token Cost** | Higher (icon URLs in output) | Lower (no icon URLs) |
| **Latency** | Blocks initial render | Progressive enhancement |
| **Reliability** | LLM can hallucinate URLs | Deterministic API calls |
| **Separation of Concerns** | Mixed responsibilities | Clean separation |
| **Error Handling** | Diagram fails if icons fail | Graceful degradation |
| **User Experience** | Slower initial render | Fast render + progressive icons |
| **Existing Architecture Fit** | Requires refactoring | Leverages existing patterns |

### Streaming Enrichment: Detailed Flow

```
Timeline:
┌─────────────────────────────────────────────────────────┐
│  0ms: LLM starts streaming D2 code                     │
│ 500ms: First partial render (structure visible)        │
│ 1000ms: Complete D2 code streamed                      │
│ 1200ms: Diagram fully rendered (no icons)              │
│ 1200ms: Icon enrichment starts (if enabled)            │
│ 1300ms: Parse nodes and extract labels                 │
│ 1400ms: Parallel icon API calls (Promise.all)          │
│ 1800ms: Icons received, D2 code enriched               │
│ 2000ms: Diagram re-rendered with icons                 │
└─────────────────────────────────────────────────────────┘

User sees:
1. Instant D2 code streaming
2. Fast initial diagram render
3. Icons "pop in" progressively (subtle animation)
```

### Why Streaming Enrichment Wins

#### 1. Separation of Concerns
```typescript
// LLM Responsibility: Structure only
const d2Code = await generateDiagram(prompt);
// Returns clean D2 without icon URLs

// Icon Service Responsibility: Visual enhancement
const enrichedCode = await enrichWithIcons(d2Code, iconsEnabled);
// Adds icon URLs deterministically
```

#### 2. Leverages Existing Architecture

**Hook Point:** `useChatInterface.ts` lines 220-225

```typescript
if (extractedD2Code.endsWith('\n')) {
  const isComplete = isD2CodeComplete(extractedD2Code);
  if (isComplete) {
    onRenderD2(extractedD2Code); // ✅ Existing: Render base diagram
    
    // ✅ NEW: Enrich with icons if enabled
    if (iconsEnabled) {
      enrichAndRenderWithIcons(extractedD2Code);
    }
  }
}
```

#### 3. Graceful Degradation

```typescript
try {
  const enrichedCode = await enrichD2WithIcons(d2Code);
  onRenderD2(enrichedCode); // Re-render with icons
} catch (error) {
  console.warn('Icon enrichment failed, showing base diagram', error);
  // Base diagram already rendered - no user impact!
}
```

#### 4. Progressive Enhancement

Icons appear one-by-one as API calls complete:

```typescript
async function enrichD2WithIcons(d2Code: string) {
  const nodes = parseNodes(d2Code);
  
  for (const node of nodes) {
    try {
      const iconUrl = await searchIcon(node.label || node.id);
      if (iconUrl) {
        d2Code = insertIconIntoNode(d2Code, node.id, iconUrl);
        onRenderD2(d2Code); // ✨ Progressive update
      }
    } catch (error) {
      // Skip this icon, continue with others
    }
  }
  
  return d2Code;
}
```

---

## Implementation Strategy

### Phase 1: User Toggle (Week 1)

**Goal:** Add icon toggle button to chat interface

**Files to Modify:**
- [`src/components/chat/ModernChatInput.tsx`](src/components/chat/ModernChatInput.tsx)

**Implementation:**

```typescript
// ModernChatInput.tsx - Add state and localStorage
const [iconsEnabled, setIconsEnabled] = useState(() => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('iconsEnabled') === 'true';
  }
  return false;
});

// Persist to localStorage
useEffect(() => {
  localStorage.setItem('iconsEnabled', String(iconsEnabled));
}, [iconsEnabled]);

// Add button in controls section (line ~177)
<Button
  type="button"
  variant={iconsEnabled ? "default" : "ghost"}
  size="sm"
  onClick={() => setIconsEnabled(!iconsEnabled)}
  disabled={!hasCredits}
  className={cn(
    "h-8 w-8 p-0 rounded-full transition-all duration-200",
    "hover:bg-muted/80 hover:scale-105",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    iconsEnabled && "bg-primary/10 hover:bg-primary/20"
  )}
  title={iconsEnabled ? "Icons enabled" : "Add icons to shapes"}
>
  <Sparkles className={cn(
    "w-4 h-4",
    iconsEnabled && "text-primary"
  )} />
</Button>

// Pass to parent component
interface ModernChatInputProps {
  // ... existing props
  iconsEnabled: boolean;
  onIconsToggle: (enabled: boolean) => void;
}
```

**Testing:**
- Toggle persists across page refreshes
- Visual feedback (color change) works
- Tooltip shows correct text

---

### Phase 2: Icon Enrichment Service (Week 1-2)

**Goal:** Create icon search and D2 enrichment service

**New File:** `src/lib/icon-enrichment-service.ts`

```typescript
/**
 * Icon Enrichment Service
 * 
 * Searches for icons and enriches D2 code with icon URLs
 */

interface IconSearchResult {
  url: string;
  name: string;
  category?: string;
}

interface NodeInfo {
  id: string;
  label?: string;
  range: { start: number; end: number };
}

/**
 * Search for icon URL using semantic search API
 */
export async function searchIcon(
  query: string
): Promise<string | null> {
  try {
    const response = await fetch(
      'https://icons.aidiagrammaker.com/api/icons/search',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      }
    );

    if (!response.ok) {
      console.warn(`Icon search failed for "${query}":`, response.status);
      return null;
    }

    const result: IconSearchResult = await response.json();
    return result.url || null;
  } catch (error) {
    console.error(`Icon search error for "${query}":`, error);
    return null;
  }
}

/**
 * Extract nodes from D2 code for icon enrichment
 * Reuses existing D2 parser
 */
async function extractNodesForEnrichment(
  d2Code: string
): Promise<NodeInfo[]> {
  // Import parser dynamically to avoid circular dependencies
  const { parseD2Elements } = await import('@/lib/d2-parser/parser/element-parser');
  
  try {
    const elements = parseD2Elements(d2Code);
    const nodes: NodeInfo[] = [];

    for (const element of elements) {
      if (element.type === 'node' && element.data) {
        // Skip special nodes that shouldn't have icons
        if (element.id === 'title' || element.id.startsWith('_')) {
          continue;
        }

        nodes.push({
          id: element.id,
          label: element.data.label || element.id,
          range: {
            start: element.range.start.line,
            end: element.range.end.line
          }
        });
      }
    }

    return nodes;
  } catch (error) {
    console.error('Failed to parse D2 code for icon enrichment:', error);
    return [];
  }
}

/**
 * Insert icon URL into D2 node definition
 */
function insertIconIntoNode(
  d2Code: string,
  nodeId: string,
  iconUrl: string
): string {
  const lines = d2Code.split('\n');
  
  // Find node definition
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    // Match node definition: "nodeId {" or "nodeId: Label {"
    const nodePattern = new RegExp(`^${escapeRegex(nodeId)}\\s*(?::|\\s*{)`);
    
    if (nodePattern.test(trimmed)) {
      // Check if node already has an icon
      if (lines[i + 1]?.trim().startsWith('icon:')) {
        console.log(`Node "${nodeId}" already has icon, skipping`);
        return d2Code;
      }
      
      // Insert icon as first property in node block
      const indent = line.match(/^\s*/)?.[0] || '';
      const iconLine = `${indent}  icon: ${iconUrl}`;
      
      // Find where to insert (after opening brace)
      if (trimmed.endsWith('{')) {
        lines.splice(i + 1, 0, iconLine);
      } else {
        // Multi-line node definition, find opening brace
        for (let j = i; j < Math.min(i + 5, lines.length); j++) {
          if (lines[j].includes('{')) {
            lines.splice(j + 1, 0, iconLine);
            break;
          }
        }
      }
      
      break;
    }
  }
  
  return lines.join('\n');
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Enrich D2 code with icons for all nodes
 * Returns enriched code and list of nodes that got icons
 */
export async function enrichD2WithIcons(
  d2Code: string,
  onProgress?: (nodeId: string, iconUrl: string | null) => void
): Promise<{ enrichedCode: string; iconCount: number }> {
  console.log('🎨 Starting icon enrichment...');
  
  // Extract nodes from D2 code
  const nodes = await extractNodesForEnrichment(d2Code);
  
  if (nodes.length === 0) {
    console.log('No nodes found for icon enrichment');
    return { enrichedCode: d2Code, iconCount: 0 };
  }

  console.log(`Found ${nodes.length} nodes to enrich with icons`);

  let enrichedCode = d2Code;
  let iconCount = 0;

  // Search icons in parallel for better performance
  const iconPromises = nodes.map(async (node) => {
    const query = node.label || node.id;
    const iconUrl = await searchIcon(query);
    
    // Callback for progress tracking
    if (onProgress) {
      onProgress(node.id, iconUrl);
    }
    
    return { node, iconUrl };
  });

  const results = await Promise.all(iconPromises);

  // Insert icons into D2 code sequentially to avoid conflicts
  for (const { node, iconUrl } of results) {
    if (iconUrl) {
      enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl);
      iconCount++;
      console.log(`✨ Added icon for "${node.id}": ${iconUrl}`);
    } else {
      console.log(`❌ No icon found for "${node.id}"`);
    }
  }

  console.log(`🎨 Icon enrichment complete: ${iconCount}/${nodes.length} icons added`);

  return { enrichedCode, iconCount };
}

/**
 * Cache for icon searches to avoid redundant API calls
 */
const iconCache = new Map<string, string | null>();

export function getCachedIcon(query: string): string | null | undefined {
  return iconCache.get(query.toLowerCase());
}

export function cacheIcon(query: string, url: string | null): void {
  iconCache.set(query.toLowerCase(), url);
}

export function clearIconCache(): void {
  iconCache.clear();
}
```

**Testing:**
- Icon search API returns valid URLs
- Parser correctly extracts nodes
- Icon insertion doesn't break D2 syntax
- Parallel icon searches complete successfully
- Error handling works (API failures, parsing errors)

---

### Phase 3: Integration with Chat Interface (Week 2)

**Goal:** Hook icon enrichment into streaming flow

**Files to Modify:**
- [`src/hooks/useChatInterface.ts`](src/hooks/useChatInterface.ts)
- [`src/hooks/useD2CodeProcessor.ts`](src/hooks/useD2CodeProcessor.ts)
- [`src/components/DiagramChatPage.tsx`](src/components/DiagramChatPage.tsx)

**Implementation:**

```typescript
// useChatInterface.ts - Add icon enrichment after D2 completion

// Add new prop
interface UseChatInterfaceProps {
  // ... existing props
  iconsEnabled: boolean; // NEW
}

// Monitor messages for streaming D2 code extraction
useEffect(() => {
  // ... existing streaming logic (lines 200-241)
  
  if (extractedD2Code.trim()) {
    onStreamingD2Code(extractedD2Code);
    onSetStreamingState({ isStreamingD2: true });
    
    if (extractedD2Code.endsWith('\n')) {
      const isComplete = isD2CodeComplete(extractedD2Code);
      if (isComplete) {
        // ✅ Render base diagram first
        onRenderD2(extractedD2Code);
        
        // ✅ NEW: Enrich with icons if enabled
        if (iconsEnabled) {
          enrichAndRenderWithIcons(extractedD2Code);
        }
      }
    }
  }
}, [messages, streamingMessageText, viewMode, iconsEnabled]);

// New function to handle icon enrichment
const enrichAndRenderWithIcons = useCallback(async (d2Code: string) => {
  try {
    onSetStreamingState({ 
      isStreamingD2: true,
      streamingMessageText: "Adding icons..." 
    });

    const { enrichedCode, iconCount } = await enrichD2WithIcons(
      d2Code,
      (nodeId, iconUrl) => {
        // Optional: Show progress
        console.log(`Icon ${iconUrl ? 'found' : 'not found'} for ${nodeId}`);
      }
    );

    if (iconCount > 0) {
      // Re-render with icons
      onStreamingD2Code(enrichedCode);
      await onRenderD2(enrichedCode);
      console.log(`✨ Added ${iconCount} icons to diagram`);
    } else {
      console.log('No icons were added');
    }

  } catch (error) {
    console.error('Icon enrichment failed:', error);
    // Base diagram is already rendered, so this is non-blocking
  } finally {
    onSetStreamingState({ 
      isStreamingD2: false,
      streamingMessageText: "" 
    });
  }
}, [onRenderD2, onStreamingD2Code, onSetStreamingState]);
```

**Pass icons enabled state through component tree:**

```typescript
// DiagramChatPage.tsx
const [iconsEnabled, setIconsEnabled] = useState(false);

const chat = useChatInterface({
  // ... existing props
  iconsEnabled, // NEW
});

// Pass to chat input
<ModernChatInput
  // ... existing props
  iconsEnabled={iconsEnabled}
  onIconsToggle={setIconsEnabled}
/>
```

**Testing:**
- Toggle enables/disables icon enrichment
- Base diagram renders before icons
- Icons appear progressively
- No errors if icon service fails
- Performance is acceptable (< 500ms for icon enrichment)

---

### Phase 4: Polish & Optimization (Week 3)

**Goal:** Add caching, analytics, and UX improvements

**Enhancements:**

1. **LocalStorage Icon Cache**
```typescript
// Persistent cache across sessions
const CACHE_KEY = 'icon-search-cache';
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days

function loadIconCacheFromStorage(): void {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const data = JSON.parse(cached);
      Object.entries(data).forEach(([query, entry]: [string, any]) => {
        if (Date.now() - entry.timestamp < CACHE_EXPIRY) {
          iconCache.set(query, entry.url);
        }
      });
    }
  } catch (error) {
    console.error('Failed to load icon cache:', error);
  }
}

function saveIconCacheToStorage(): void {
  try {
    const data: Record<string, any> = {};
    iconCache.forEach((url, query) => {
      data[query] = { url, timestamp: Date.now() };
    });
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save icon cache:', error);
  }
}
```

2. **Loading State UI**
```typescript
// Show subtle badge when enriching
{isEnrichingIcons && (
  <Badge variant="secondary" className="animate-pulse">
    <Sparkles className="w-3 h-3 mr-1" />
    Adding icons...
  </Badge>
)}
```

3. **Analytics Tracking**
```typescript
// Track icon usage
trackEvent('icon_enrichment', {
  enabled: iconsEnabled,
  nodeCount: nodes.length,
  iconCount: iconCount,
  duration: enrichmentTime,
  cacheHitRate: cacheHits / totalSearches
});
```

4. **Error Recovery**
```typescript
// Retry failed icon searches with exponential backoff
async function searchIconWithRetry(
  query: string,
  maxRetries: number = 2
): Promise<string | null> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await searchIcon(query);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(Math.pow(2, i) * 1000); // 1s, 2s, 4s...
    }
  }
  return null;
}
```

5. **Smart Defaults (Future)**
```typescript
// Auto-enable icons for certain diagram types
function shouldAutoEnableIcons(diagramType: string): boolean {
  const iconBeneficialTypes = [
    'system_architecture',
    'network_architecture',
    'cloud_architecture'
  ];
  return iconBeneficialTypes.includes(diagramType);
}
```

---

## Files to Modify

### New Files
1. **`src/lib/icon-enrichment-service.ts`** - Core icon search and enrichment logic

### Modified Files
1. **`src/components/chat/ModernChatInput.tsx`** - Add icon toggle button
2. **`src/hooks/useChatInterface.ts`** - Hook enrichment after D2 completion
3. **`src/hooks/useD2CodeProcessor.ts`** - Add icons enabled state
4. **`src/components/DiagramChatPage.tsx`** - Pass icons state through props
5. **`src/lib/d2-parser/parser/element-parser.ts`** - Export node extraction (if needed)

---

## Key Architectural Benefits

### 1. Progressive Enhancement
✅ Diagrams work perfectly without icons  
✅ Icons enhance when enabled  
✅ No breaking changes to existing functionality  

### 2. Performance
✅ No latency impact when icons disabled  
✅ Parallel API calls for fast enrichment  
✅ Base diagram renders before icons  
✅ Debounced re-rendering  

### 3. Reliability
✅ Icon failures don't break diagrams  
✅ Graceful degradation  
✅ Error recovery with retries  
✅ Cache reduces API dependency  

### 4. Flexibility
✅ Easy to add/remove features  
✅ User control via toggle  
✅ Future: icon picker, custom icons  
✅ Future: bulk operations  

### 5. Clean Architecture
✅ LLM focuses on structure  
✅ Service handles visual enhancement  
✅ Clear separation of concerns  
✅ Testable components  

### 6. User Experience
✅ Fast initial render  
✅ Visual feedback during enrichment  
✅ No blocking operations  
✅ Respect user preferences  

---

## Testing Strategy

### Unit Tests
```typescript
// icon-enrichment-service.test.ts
describe('Icon Enrichment Service', () => {
  it('should search for icons via API', async () => {
    const url = await searchIcon('database');
    expect(url).toBeTruthy();
    expect(url).toMatch(/^https?:\/\//);
  });

  it('should extract nodes from D2 code', async () => {
    const d2Code = 'A: Server\nB: Database';
    const nodes = await extractNodesForEnrichment(d2Code);
    expect(nodes).toHaveLength(2);
  });

  it('should insert icon into node definition', () => {
    const d2Code = 'Server {\n  shape: rectangle\n}';
    const enriched = insertIconIntoNode(d2Code, 'Server', 'https://icon.url');
    expect(enriched).toContain('icon: https://icon.url');
  });

  it('should handle API failures gracefully', async () => {
    const result = await enrichD2WithIcons('A: Test');
    expect(result).toBeDefined();
    // Should not throw even if API fails
  });
});
```

### Integration Tests
- Toggle button shows correct states
- Icons appear after diagram renders
- Cache persists across page refreshes
- Error states don't break UI

### Performance Tests
- Icon enrichment completes in < 500ms for 10 nodes
- Parallel API calls work correctly
- Cache reduces API calls by 80%+

---

## Future Enhancements

### Phase 5: Advanced Features (Future)

1. **Icon Picker UI**
   - Let users choose from multiple icon options
   - Show preview before applying
   - Custom icon upload

2. **Bulk Operations**
   - "Remove all icons" button
   - "Refresh icons" to update from API
   - "Export diagram without icons"

3. **Smart Suggestions**
   - ML-based icon recommendations
   - Context-aware icon selection
   - Learn from user preferences

4. **Icon Library Management**
   - Browse icon library
   - Favorite icons
   - Recent icons

5. **Collaboration Features**
   - Team icon libraries
   - Shared icon preferences
   - Icon approval workflow

---

## Decision Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-02-04 | User-configurable over automatic | Respects user preference, avoids latency impact |
| 2026-02-04 | Streaming enrichment over initial generation | Clean separation, graceful degradation, leverages existing architecture |
| 2026-02-04 | Default toggle OFF | Conservative approach, users opt-in |
| 2026-02-04 | LocalStorage for persistence | Simple, no backend needed |
| 2026-02-04 | Parallel icon searches | Better performance than sequential |

---

## References

- [D2 Icons Documentation](https://d2lang.com/tour/icons/)
- [Terrastruct Icon Collection](https://icons.terrastruct.com)
- Icon Search API: `https://icons.aidiagrammaker.com/api/icons/search`
- Current codebase analysis: See architecture sections above

---

## Questions & Answers

**Q: Why not include icons in the LLM prompt?**  
A: LLM would need to make icon API calls (tool use) or have icon URLs in context, increasing complexity, token costs, and latency. Streaming enrichment is cleaner.

**Q: What if the icon service goes down?**  
A: Base diagrams still work perfectly. Icons gracefully fail to load, no user impact.

**Q: Why default to OFF instead of ON?**  
A: Conservative approach for initial rollout. Can change to ON after gathering usage data and user feedback.

**Q: How to handle diagrams with 50+ nodes?**  
A: Parallel icon searches scale well. Can add batching or progressive enrichment if needed.

**Q: Can users customize icon selection?**  
A: Phase 5 enhancement. Initial version uses automatic semantic search.

---

## Conclusion

This design provides a robust, user-friendly way to add icons to D2 diagrams without compromising performance or reliability. The phased approach allows for iterative improvements and user feedback integration.

**Next Steps:**
1. Review this design with team
2. Create technical tasks for each phase
3. Start with Phase 1 implementation
4. Gather user feedback after each phase
5. Iterate based on usage data

---

**Last Updated:** February 4, 2026  
**Author:** AI Architecture Team  
**Status:** Ready for Implementation
