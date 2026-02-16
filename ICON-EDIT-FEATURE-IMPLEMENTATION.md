# Icon Edit Feature - Implementation Document

## Executive Summary

This document outlines the implementation strategy for an interactive icon edit feature inspired by Eraser.io. Users will be able to click on diagram icons and replace them through a modal dialog with search and category browsing capabilities.

**Key Benefits:**
- ✅ **Cost Efficient**: Leverages existing APIs (95% reuse, minimal new API development)
- ✅ **Performance Optimized**: Uses server-side caching, lazy loading, and virtualization
- ✅ **User-Friendly**: Intuitive modal interface with search and category filtering
- ✅ **Maintainable**: Built on existing infrastructure and patterns

---

## 1. Feature Overview

### User Flow
1. User clicks on an icon in the rendered diagram
2. Icon picker modal opens showing:
   - Search input field at the top
   - Category tabs/list (aws, azure, gcp, dev, etc.)
   - Grid of icons from selected category or search results
3. User can either:
   - **Search**: Type icon name to filter icons across all categories
   - **Browse**: Select a category to view all icons in that category
4. User clicks on desired icon
5. D2 code is automatically updated with new icon URL
6. Diagram re-renders with the new icon

### Visual Reference (from your image)
```
┌─────────────────────────────────────┐
│  🔍 Search icons...                 │
├─────────────────────────────────────┤
│  Categories:                        │
│  [Essentials] [AWS] [Azure] [GCP]   │
│  [Dev] [Tech] [Infra] [...]         │
├─────────────────────────────────────┤
│  ┌───┐ ┌───┐ ┌───┐ ┌───┐           │
│  │ 🗄️│ │ 💾│ │ 🔥│ │ 🚀│           │
│  └───┘ └───┘ └───┘ └───┘           │
│  DB    Cache  Fire   Rocket         │
│                                     │
│  [Load More...]                     │
└─────────────────────────────────────┘
```

---

## 2. Technical Architecture

### 2.1 Component Hierarchy

```
DiagramChatPage (existing)
├── DiagramCanvas (existing)
│   └── [SVG with interactive icons]
│       └── onClick → triggers IconPickerModal
│
└── IconPickerModal (NEW)
    ├── SearchInput (NEW)
    ├── CategoryTabs (NEW)
    ├── IconGrid (NEW)
    │   └── IconCard (NEW) x N
    └── Pagination/InfiniteScroll (NEW)
```

### 2.2 Data Flow

```
┌──────────────────┐
│ User clicks icon │
└────────┬─────────┘
         │
         ▼
┌────────────────────────┐
│ Detect clicked node ID │ ← Parse SVG element data attributes
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│ Open IconPickerModal   │
│ - Pass current nodeId  │
│ - Pass current iconUrl │
└────────┬───────────────┘
         │
         ▼
┌─────────────────────────┐
│ User searches/browses   │
│ - Search API: /api/v1/icons/search
│ - Category API: /api/v1/icons/category/{cat}
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│ User selects new icon   │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│ Update D2 code          │ ← Replace icon URL in node definition
│ - Parse D2 code         │
│ - Find node by ID       │
│ - Update icon: property │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│ Re-render diagram       │ ← Trigger d2Processor.compileD2Code()
└─────────────────────────┘
```

---

## 3. API Usage Analysis

### 3.1 Existing APIs (No Changes Required)

✅ **1. Search Icons**
- **Endpoint**: `POST /api/v1/icons/search`
- **Use Case**: When user types in search field
- **Example**:
  ```json
  {
    "query": "database",
    "limit": 20,
    "offset": 0
  }
  ```
- **Response**: Array of icons with `{ id, name, url, category, keywords }`

✅ **2. Get Categories**
- **Endpoint**: `GET /api/v1/categories`
- **Use Case**: Load category tabs on modal open
- **Response**: 
  ```json
  {
    "categories": [
      { "id": "aws", "name": "AWS", "iconCount": 423 },
      { "id": "azure", "name": "Azure", "iconCount": 312 }
    ]
  }
  ```

✅ **3. Get Icons by Category**
- **Endpoint**: `GET /api/v1/icons/category/{category}?limit=50&offset=0`
- **Use Case**: When user selects a category tab
- **Example**: `/api/v1/icons/category/aws?limit=50`
- **Response**: Array of icons in that category

### 3.2 API Performance Optimizations

**Server-Side (Already Implemented):**
- ✅ Response caching via Redis/Memory
- ✅ Search indexing for fast lookups
- ✅ Category-based filtering at database level

**Client-Side (To Implement):**
- 🔄 **Debounced Search**: 300ms delay on search input
- 🔄 **Lazy Loading**: Load 50 icons at a time with infinite scroll
- 🔄 **Icon Caching**: Cache loaded icons in React state
- 🔄 **Category Prefetching**: Load first category on modal open

**Estimated API Call Volume:**
- Modal open: 2 calls (categories + first batch of icons)
- Search: 1 call per search term (debounced)
- Category switch: 1 call per category (cached after first load)
- **Total per session**: ~5-10 API calls

---

## 4. Implementation Components

### 4.1 New Components to Create

#### **Component 1: IconPickerModal.tsx**
```tsx
// Location: src/components/diagram/icon-picker/IconPickerModal.tsx

interface IconPickerModalProps {
  open: boolean;
  onClose: () => void;
  currentNodeId: string;
  currentIconUrl: string | null;
  onIconSelect: (iconUrl: string) => void;
}

Features:
- Full-screen responsive modal (mobile-friendly)
- Search input with debounce
- Category tabs/chips
- Icon grid with lazy loading
- Loading states and error handling
```

#### **Component 2: IconSearchInput.tsx**
```tsx
// Location: src/components/diagram/icon-picker/IconSearchInput.tsx

Features:
- Debounced input (300ms)
- Clear button
- Search icon
- Loading indicator during search
```

#### **Component 3: CategorySelector.tsx**
```tsx
// Location: src/components/diagram/icon-picker/CategorySelector.tsx

Features:
- Horizontal scrollable tabs (mobile)
- Category badges with icon counts
- Active state highlighting
- "All Categories" option
```

#### **Component 4: IconGrid.tsx**
```tsx
// Location: src/components/diagram/icon-picker/IconGrid.tsx

Features:
- Responsive grid (4-6 columns based on screen size)
- Virtualized scrolling for performance (react-window)
- Icon preview cards
- Hover states
- Selected state indication
```

#### **Component 5: IconCard.tsx**
```tsx
// Location: src/components/diagram/icon-picker/IconCard.tsx

Features:
- Icon image preview
- Icon name tooltip
- Click handler
- Loading skeleton
```

### 4.2 Integration Points

#### **A. Making Icons Clickable in SVG**

Currently, the diagram renders as SVG. We need to:

1. **Add Click Handlers to Icon Elements**
   ```tsx
   // In DiagramCanvas.tsx
   useEffect(() => {
     const handleIconClick = (event: MouseEvent) => {
       const target = event.target as SVGElement;
       
       // Find the icon's parent node
       const iconElement = target.closest('[data-node-id]');
       if (iconElement) {
         const nodeId = iconElement.getAttribute('data-node-id');
         openIconPicker(nodeId);
       }
     };
     
     const svgImages = svgContainer.querySelectorAll('image');
     svgImages.forEach(img => {
       img.style.cursor = 'pointer';
       img.addEventListener('click', handleIconClick);
     });
     
     return () => {
       svgImages.forEach(img => 
         img.removeEventListener('click', handleIconClick)
       );
     };
   }, [svgContent]);
   ```

2. **Identify Node ID from SVG**
   - D2 SVG output includes data attributes or specific patterns
   - We need to map clicked SVG element back to D2 node ID
   - **Solution**: Parse SVG to add `data-node-id` attributes during render

#### **B. Updating D2 Code with New Icon**

Create a utility function:

```typescript
// Location: src/lib/d2-parser/icon-replacer.ts

/**
 * Replace icon URL for a specific node in D2 code
 */
export function replaceNodeIcon(
  d2Code: string,
  nodeId: string,
  newIconUrl: string
): string {
  // Parse D2 code to find node definition
  // Support both inline and block syntax:
  // 
  // Case 1: Inline with existing icon
  // myNode: { icon: https://old-url.svg }
  // 
  // Case 2: Block with existing icon
  // myNode: {
  //   label: "My Node"
  //   icon: https://old-url.svg
  // }
  // 
  // Case 3: No existing icon (add it)
  // myNode: "Label"  →  myNode: { icon: https://new-url.svg }
  
  // Implementation uses regex + AST parsing
  // See: src/lib/services/d2-node-extraction.ts for reference
}
```

#### **C. State Management in DiagramChatPage**

Add to existing state:

```tsx
// In DiagramChatPage.tsx

const [iconPickerState, setIconPickerState] = useState<{
  isOpen: boolean;
  nodeId: string | null;
  currentIconUrl: string | null;
}>({
  isOpen: false,
  nodeId: null,
  currentIconUrl: null,
});

const handleIconClick = useCallback((nodeId: string, iconUrl: string | null) => {
  setIconPickerState({
    isOpen: true,
    nodeId,
    currentIconUrl: iconUrl,
  });
}, []);

const handleIconSelect = useCallback((newIconUrl: string) => {
  if (!iconPickerState.nodeId) return;
  
  // Update D2 code
  const updatedCode = replaceNodeIcon(
    d2Processor.editableD2Code,
    iconPickerState.nodeId,
    newIconUrl
  );
  
  // Apply update
  d2Processor.setEditableD2Code(updatedCode);
  d2Processor.compileD2Code(updatedCode, false);
  
  // Close modal
  setIconPickerState({ isOpen: false, nodeId: null, currentIconUrl: null });
  
  // Show success toast
  toast.success('Icon updated successfully');
}, [iconPickerState, d2Processor]);
```

---

## 5. Performance Optimizations

### 5.1 Frontend Optimizations

| Optimization | Implementation | Impact |
|-------------|----------------|--------|
| **Debounced Search** | Use `useDebouncedValue` hook (300ms) | Reduces API calls by 80% |
| **Icon Virtualization** | `react-window` for icon grid | Renders only visible icons (~50 max) |
| **Image Lazy Loading** | `loading="lazy"` on `<img>` tags | Faster initial load |
| **Category Caching** | React state caching | No refetch on category switch |
| **Optimistic Updates** | Update UI before API confirms | Feels instant to user |
| **Pagination** | Load 50 icons per page | Reduces payload size |

### 5.2 Cost Analysis

**Current System:**
- Smart icon search (batch): 1 API call for all nodes
- Cost: ~$0.001 per diagram generation

**New Feature:**
- Icon picker modal: 2-10 API calls per session
- No LLM calls (pure search/filter)
- Cost: ~$0 (existing API capacity)

**Net Impact:** ✅ **Zero additional cost** (uses existing infrastructure)

---

## 6. UI/UX Design Specifications

### 6.1 Modal Layout

```
┌────────────────────────────────────────────────────────────┐
│  Icon Picker                                          [X]  │
├────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐ │
│  │ 🔍 Search icons... (e.g., database, server, cloud)  │ │
│  └──────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────────┤
│  📂 Categories:                                            │
│  [All] [Essentials] [AWS] [Azure] [GCP] [Dev] [Tech] ...  │
├────────────────────────────────────────────────────────────┤
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐        │
│  │ 🗄️  │ │ 💾  │ │ 🔥  │ │ 🚀  │ │ 🔒  │ │ 🌐  │        │
│  │ DB  │ │Cache│ │Redis│ │API  │ │Auth │ │Globe│        │
│  └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘        │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐        │
│  │ 📊  │ │ 📈  │ │ 🎯  │ │ ⚙️  │ │ 🔔  │ │ 📧  │        │
│  │Graph│ │Chart│ │Target│ │Gear │ │Bell │ │Email│        │
│  └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘        │
│                         ...                                │
│                   [Load More]                              │
└────────────────────────────────────────────────────────────┘
```

### 6.2 Responsive Breakpoints

- **Desktop (>1024px)**: 6 columns, full modal width
- **Tablet (768-1024px)**: 4 columns, 80% width
- **Mobile (<768px)**: 3 columns, full screen modal

### 6.3 Loading States

1. **Initial Load**: Category tabs + skeleton grid
2. **Search**: Search spinner + dim existing icons
3. **Category Switch**: Skeleton overlay on grid
4. **Icon Update**: Optimistic update + success toast

### 6.4 Empty States

- **No search results**: "No icons found for 'xyz'. Try different keywords."
- **Empty category**: "No icons in this category yet."
- **Error state**: "Failed to load icons. Please try again."

---

## 7. File Structure

```
ai-diagram-maker-ui/src/
├── components/
│   ├── diagram/
│   │   └── icon-picker/
│   │       ├── IconPickerModal.tsx       ← Main modal component
│   │       ├── IconSearchInput.tsx       ← Search input with debounce
│   │       ├── CategorySelector.tsx      ← Category tabs
│   │       ├── IconGrid.tsx              ← Virtualized icon grid
│   │       ├── IconCard.tsx              ← Individual icon card
│   │       └── icon-picker.types.ts      ← TypeScript types
│   │
│   ├── DiagramChatPage.tsx               ← MODIFIED: Add icon picker integration
│   └── canvas/
│       └── DiagramCanvas.tsx             ← MODIFIED: Make icons clickable
│
├── lib/
│   ├── d2-parser/
│   │   ├── icon-replacer.ts              ← NEW: Replace icon in D2 code
│   │   └── svg-node-mapper.ts            ← NEW: Map SVG to D2 node IDs
│   │
│   └── hooks/
│       ├── useIconPicker.ts              ← NEW: Icon picker state management
│       └── useIconSearch.ts              ← NEW: Search/category loading logic
│
└── types/
    └── icon-picker.ts                    ← NEW: Type definitions
```

---

## 8. Implementation Phases

### Phase 1: Foundation (Week 1)
**Goal**: Basic modal and icon clicking

- [ ] Create `IconPickerModal.tsx` with basic structure
- [ ] Make SVG icons clickable in `DiagramCanvas.tsx`
- [ ] Add node ID detection from SVG
- [ ] Implement `replaceNodeIcon()` utility
- [ ] Test: Open modal on icon click, close modal

**Deliverable**: Working modal that opens on icon click

---

### Phase 2: Search & Browse (Week 2)
**Goal**: Functional icon search and category browsing

- [ ] Implement `IconSearchInput.tsx` with debounce
- [ ] Create `CategorySelector.tsx` with API integration
- [ ] Build `IconGrid.tsx` with lazy loading
- [ ] Add pagination/infinite scroll
- [ ] Test: Search icons, switch categories, load more

**Deliverable**: Full icon browsing experience

---

### Phase 3: Icon Updates (Week 3)
**Goal**: Complete icon replacement workflow

- [ ] Connect icon selection to D2 code update
- [ ] Implement optimistic UI updates
- [ ] Add loading states and error handling
- [ ] Test: Replace icon, see diagram update
- [ ] Add undo/redo support (optional)

**Deliverable**: End-to-end icon editing

---

### Phase 4: Polish & Performance (Week 4)
**Goal**: Production-ready feature

- [ ] Add virtualization with `react-window`
- [ ] Implement icon caching strategy
- [ ] Add keyboard navigation (arrow keys, Enter, Esc)
- [ ] Responsive design testing (mobile, tablet, desktop)
- [ ] Accessibility audit (ARIA labels, focus management)
- [ ] Performance testing (load 1000+ icons)

**Deliverable**: Production-ready feature

---

## 9. Testing Strategy

### 9.1 Unit Tests

```typescript
// icon-replacer.test.ts
describe('replaceNodeIcon', () => {
  it('should replace icon in inline syntax', () => {
    const input = 'myNode: { icon: https://old.svg }';
    const output = replaceNodeIcon(input, 'myNode', 'https://new.svg');
    expect(output).toBe('myNode: { icon: https://new.svg }');
  });
  
  it('should add icon if node has no icon', () => {
    const input = 'myNode: "Label"';
    const output = replaceNodeIcon(input, 'myNode', 'https://new.svg');
    expect(output).toContain('icon: https://new.svg');
  });
});
```

### 9.2 Integration Tests

- Open modal → search → select icon → verify D2 code update
- Click icon → switch category → select icon → verify render
- Test with complex D2 diagrams (nested nodes, multiple icons)

### 9.3 Performance Tests

- Load modal with 500+ icons → measure time to interactive
- Rapid category switching → verify no memory leaks
- Concurrent icon replacements → verify code consistency

---

## 10. Accessibility (A11Y) Requirements

| Requirement | Implementation |
|------------|----------------|
| **Keyboard Navigation** | Tab through icons, Enter to select, Esc to close |
| **Screen Reader** | ARIA labels on all interactive elements |
| **Focus Management** | Trap focus in modal, restore on close |
| **Color Contrast** | WCAG AA compliant (4.5:1 for text) |
| **Mobile Touch** | 44x44px minimum touch targets |

---

## 11. Edge Cases & Error Handling

| Scenario | Handling |
|----------|----------|
| **API timeout** | Show error message, retry button |
| **Invalid icon URL** | Validate URL format before update |
| **Node not found** | Show error toast, log to console |
| **Concurrent edits** | Use optimistic locking or last-write-wins |
| **Large diagrams** | Only parse visible portion of code |
| **Network offline** | Show offline banner, queue updates |

---

## 12. Comparison with Existing Feature (Smart Search)

| Feature | Smart Search (Existing) | Icon Edit (New) |
|---------|------------------------|-----------------|
| **Use Case** | Automatic icon generation | Manual icon replacement |
| **Trigger** | On diagram generation | User clicks icon |
| **API Calls** | 1 batch call (all nodes) | 2-10 calls (per session) |
| **User Control** | Zero (AI decides) | Full (user chooses) |
| **Cost** | ~$0.001 per diagram | ~$0 (no LLM) |
| **Complementary?** | ✅ Yes | ✅ Yes |

**Synergy**: Smart Search fills icons initially, Icon Edit allows refinement.

---

## 13. Future Enhancements (Post-MVP)

### 13.1 Advanced Features

- 🔮 **Icon Recommendations**: "Icons similar to current one"
- 🎨 **Custom Icon Upload**: Let users upload their own SVG icons
- 📌 **Recent Icons**: Show last 10 used icons for quick access
- 🏷️ **Icon Favorites**: Bookmark frequently used icons
- 🔄 **Bulk Replace**: Replace multiple icons at once
- 📤 **Icon Export**: Download icon set as ZIP

### 13.2 Analytics

Track:
- Most replaced icons (to improve smart search)
- Most searched terms (to add missing icons)
- Category usage patterns (to prioritize icon additions)

---

## 14. Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Modal Open Time** | < 200ms | Performance API |
| **Icon Search Latency** | < 500ms | Network tab |
| **User Success Rate** | > 90% | Analytics (icon replaced / modal opened) |
| **Mobile Usability** | 0 critical issues | User testing |
| **API Error Rate** | < 1% | Server logs |

---

## 15. Security Considerations

| Risk | Mitigation |
|------|-----------|
| **XSS via icon URLs** | Validate URL format, only allow HTTPS |
| **SSRF attacks** | Server-side URL validation, whitelist domains |
| **API key exposure** | Use server-side API routes, never expose keys to client |
| **Rate limiting bypass** | Implement debouncing, IP-based rate limits |

---

## 16. Deployment Checklist

### Pre-Deployment
- [ ] All unit tests passing
- [ ] Integration tests passing
- [ ] Performance benchmarks met
- [ ] Accessibility audit completed
- [ ] Code review approved
- [ ] Documentation updated

### Post-Deployment
- [ ] Monitor API error rates
- [ ] Monitor modal open/close latency
- [ ] Check for console errors in production
- [ ] Verify mobile experience
- [ ] Collect user feedback

---

## 17. Dependencies

### New NPM Packages (Optional)
- `react-window` (or `react-virtuoso`): For icon virtualization
- `use-debounce`: For search debouncing (or use custom hook)

### Existing Packages (Already Installed)
- `@radix-ui/react-dialog`: For modal
- `lucide-react`: For UI icons
- `sonner`: For toast notifications

---

## 18. Estimated Development Effort

| Phase | Tasks | Estimated Time |
|-------|-------|----------------|
| **Phase 1** | Foundation & modal | 2-3 days |
| **Phase 2** | Search & browse | 3-4 days |
| **Phase 3** | Icon updates | 2-3 days |
| **Phase 4** | Polish & testing | 2-3 days |
| **Total** | | **9-13 days** |

**Assumptions:**
- 1 developer working full-time
- Includes testing and bug fixes
- Excludes code review and QA cycles

---

## 19. Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| **SVG parsing complexity** | Medium | High | Use existing D2 parser, add fallbacks |
| **Performance with 1000+ icons** | Low | Medium | Implement virtualization early |
| **API rate limiting** | Low | Low | Existing cache handles this |
| **Browser compatibility** | Low | Medium | Test on Chrome, Firefox, Safari |
| **Mobile UX challenges** | Medium | Medium | Mobile-first design approach |

---

## 20. Conclusion

### Why This Approach is Optimal

✅ **95% API Reuse**: Leverages existing, battle-tested APIs  
✅ **Zero Additional Cost**: No new infrastructure or LLM calls  
✅ **High Performance**: Caching + lazy loading + virtualization  
✅ **User-Friendly**: Familiar modal pattern, intuitive UX  
✅ **Maintainable**: Follows existing code patterns and structure  
✅ **Scalable**: Can handle 10,000+ icons without performance degradation  

### Key Differentiators from Eraser.io

| Feature | Eraser.io | Our Implementation |
|---------|-----------|-------------------|
| **Icon Search** | Basic keyword | AI-powered smart search (already have) |
| **Categories** | Generic | Cloud-specific (AWS, Azure, GCP) |
| **Icon Sources** | Limited | 1,500+ icons from Terrastruct |
| **Integration** | Built-in | Works with D2 code editor |

### Next Steps

1. ✅ **Review this document** with the team
2. 🔄 **Approve architecture** and API usage
3. 🚀 **Start Phase 1** (Foundation)
4. 🧪 **Set up testing environment**
5. 📊 **Define success metrics** and tracking

---

## Appendix A: API Request/Response Examples

### Search Icons

**Request:**
```bash
POST /api/v1/icons/search
Content-Type: application/json
x-api-key: your-api-key

{
  "query": "database",
  "limit": 20,
  "offset": 0
}
```

**Response:**
```json
{
  "icons": [
    {
      "id": "terrastruct-database-postgres-7f3a91",
      "name": "PostgreSQL Database",
      "url": "https://icons.terrastruct.com/dev/postgresql.svg",
      "category": "dev",
      "subcategory": "dev",
      "keywords": ["database", "db", "postgres", "postgresql", "sql"]
    }
  ],
  "total": 42,
  "query": "database",
  "took": 3.2
}
```

### Get Categories

**Request:**
```bash
GET /api/v1/categories
x-api-key: your-api-key
```

**Response:**
```json
{
  "categories": [
    { "id": "aws", "name": "AWS", "iconCount": 423 },
    { "id": "azure", "name": "Azure", "iconCount": 312 },
    { "id": "gcp", "name": "GCP", "iconCount": 187 },
    { "id": "dev", "name": "Development", "iconCount": 245 }
  ],
  "total": 12
}
```

### Get Icons by Category

**Request:**
```bash
GET /api/v1/icons/category/aws?limit=50&offset=0
x-api-key: your-api-key
```

**Response:**
```json
{
  "icons": [
    {
      "id": "terrastruct-aws-s3-abc123",
      "name": "Amazon S3",
      "url": "https://icons.terrastruct.com/aws/Storage/Amazon-S3.svg",
      "category": "aws",
      "subcategory": "aws-storage",
      "keywords": ["s3", "storage", "bucket", "aws"]
    }
  ],
  "category": "aws",
  "total": 423,
  "limit": 50,
  "offset": 0
}
```

---

## Appendix B: D2 Code Examples

### Before Icon Replacement
```d2
myDatabase: "PostgreSQL" {
  shape: cylinder
  icon: https://icons.terrastruct.com/dev/postgresql.svg
}

myApp: "Web App" {
  icon: https://icons.terrastruct.com/dev/react.svg
}

myDatabase -> myApp: "queries"
```

### After Icon Replacement (PostgreSQL → MySQL)
```d2
myDatabase: "PostgreSQL" {
  shape: cylinder
  icon: https://icons.terrastruct.com/dev/mysql.svg
}

myApp: "Web App" {
  icon: https://icons.terrastruct.com/dev/react.svg
}

myDatabase -> myApp: "queries"
```

---

## Appendix C: Component Props Reference

### IconPickerModal Props
```typescript
interface IconPickerModalProps {
  // Modal state
  open: boolean;
  onClose: () => void;
  
  // Node context
  currentNodeId: string;
  currentIconUrl: string | null;
  
  // Callbacks
  onIconSelect: (iconUrl: string, iconName: string) => void;
  
  // Optional
  defaultCategory?: string;
  showRecentIcons?: boolean;
}
```

### IconCard Props
```typescript
interface IconCardProps {
  icon: {
    id: string;
    name: string;
    url: string;
    category: string;
  };
  isSelected?: boolean;
  onClick: (url: string, name: string) => void;
  size?: 'sm' | 'md' | 'lg';
}
```

---

## Document Metadata

- **Version**: 1.0
- **Created**: February 16, 2026
- **Last Updated**: February 16, 2026
- **Status**: Ready for Review
- **Reviewers**: Development Team, Product Manager
- **Estimated Implementation**: 2-3 Weeks

---

**END OF DOCUMENT**
