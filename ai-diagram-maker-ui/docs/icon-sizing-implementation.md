# Icon Sizing Implementation Guide

**Version**: 1.0  
**Date**: February 5, 2026  
**Status**: Active

## Overview

This document explains the approaches, limitations, and best practices for controlling icon sizes in D2 diagrams within the AI Diagram Maker platform.

---

## Problem Statement

In D2 diagrams, icons are embedded within nodes using the `icon` property:

```d2
Start: {
  shape: oval
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  style.fill: "#e1f5fe"
  width: 100
  height: 60
}
```

**Issue**: When you set `width` and `height` on a node, these properties control the **entire node container**, not just the icon. D2 does not provide a native property to control icon size independently from the node dimensions.

### User Expectation vs. Reality

| User Expectation | Reality |
|-----------------|---------|
| `width`/`height` controls icon size | `width`/`height` controls entire node |
| Icon resizes independently | Icon scales proportionally with node |
| Separate icon sizing property exists | No such property in D2 specification |

---

## Approach Comparison

### Option 1: Adjust Node Dimensions ⭐ **RECOMMENDED**

**Strategy**: Modify the node's `width` and `height` properties to indirectly control icon display size.

#### Implementation

```d2
# Large icon (large node)
Start: {
  shape: oval
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  style.fill: "#e1f5fe"
  width: 100
  height: 60
}

# Medium icon (medium node)
Start: {
  shape: oval
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  style.fill: "#e1f5fe"
  width: 70
  height: 45
}

# Small icon (small node)
Start: {
  shape: oval
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  style.fill: "#e1f5fe"
  width: 50
  height: 35
}
```

#### Pros
- ✅ **Native D2 support** - Works immediately without code changes
- ✅ **Consistent behavior** - Guaranteed compatibility across all exports (SVG, PNG, Draw.io)
- ✅ **Simple implementation** - No additional infrastructure required
- ✅ **Predictable rendering** - D2's layout engine handles everything
- ✅ **Zero latency** - No API calls or server-side processing
- ✅ **Offline compatible** - Works without network connectivity

#### Cons
- ⚠️ **Affects entire node** - Cannot resize icon independently
- ⚠️ **Label considerations** - May need to adjust text size with smaller nodes
- ⚠️ **Aspect ratio matters** - Need to maintain proper width/height ratios

#### When to Use
- Default approach for most use cases
- When consistency across export formats is critical
- When performance and simplicity are priorities
- When working offline or with limited network

---

### Option 2: SVG URL Parameters ❌ **NOT SUPPORTED**

**Strategy**: Append query parameters to SVG URLs to request specific sizes.

#### Attempted Implementation

```d2
# Attempted syntax (does not work)
Start: {
  shape: oval
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg?size=24
  style.fill: "#e1f5fe"
}
```

#### Why This Doesn't Work

1. **CDN limitations**: Most icon CDNs (including Terrastruct) serve static SVG files
2. **No server-side processing**: CDNs don't dynamically resize SVGs based on URL parameters
3. **SVG format**: SVGs are served as-is with their original viewBox dimensions
4. **D2 doesn't support it**: D2 treats icon URLs as simple references, not dynamic resources

#### Status
**❌ Not viable** - Do not use this approach

---

### Option 3: Custom Icon Resizing Service ⚠️ **ADVANCED**

**Strategy**: Create a serverless API endpoint that fetches, resizes, and serves SVG icons dynamically.

#### Architecture

```
User Request → D2 Diagram → Custom Icon URL with size param
                              ↓
                    /api/icons/resize endpoint
                              ↓
                    Fetch original SVG from CDN
                              ↓
                    Parse and modify SVG dimensions
                              ↓
                    Cache resized version
                              ↓
                    Return modified SVG
```

#### Proposed API Endpoint

```typescript
// New endpoint: /api/icons/resize

interface ResizeIconRequest {
  url: string;      // Original icon URL
  size?: number;    // Target size (width/height in px)
  width?: number;   // Custom width
  height?: number;  // Custom height
}

interface ResizeIconResponse {
  url: string;      // URL to resized SVG
  cached: boolean;  // Whether result was cached
}
```

#### Example Usage

```d2
Start: {
  shape: oval
  icon: https://icons.aidiagrammaker.com/api/icons/resize?url=https://icons.terrastruct.com/arrows%2Fplay-button.svg&size=24
  style.fill: "#e1f5fe"
}

Process: {
  shape: rectangle
  icon: https://icons.aidiagrammaker.com/api/icons/resize?url=https://icons.terrastruct.com/arrows%2Flooping-arrows-2.svg&width=32&height=32
  style.fill: "#f3e5f5"
}
```

#### Implementation Requirements

**1. New API Route** (`ai-diagram-maker-icons/app/api/icons/resize/route.ts`)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { resizeSVG } from '@/lib/utils/svg-resizer';
import { getCachedResizedIcon, cacheResizedIcon } from '@/lib/utils/resize-cache';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sourceUrl = searchParams.get('url');
  const size = searchParams.get('size');
  const width = searchParams.get('width');
  const height = searchParams.get('height');

  // Validation
  if (!sourceUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  // Generate cache key
  const cacheKey = `${sourceUrl}:${size || width}:${height}`;
  
  // Check cache
  const cached = getCachedResizedIcon(cacheKey);
  if (cached) {
    return new NextResponse(cached, {
      headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=31536000' }
    });
  }

  try {
    // Fetch original SVG
    const response = await fetch(sourceUrl);
    const originalSvg = await response.text();

    // Resize SVG
    const targetWidth = width ? parseInt(width) : (size ? parseInt(size) : undefined);
    const targetHeight = height ? parseInt(height) : (size ? parseInt(size) : undefined);
    const resizedSvg = resizeSVG(originalSvg, targetWidth, targetHeight);

    // Cache result
    cacheResizedIcon(cacheKey, resizedSvg);

    return new NextResponse(resizedSvg, {
      headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=31536000' }
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to resize icon' }, { status: 500 });
  }
}
```

**2. SVG Resizing Utility** (`ai-diagram-maker-icons/lib/utils/svg-resizer.ts`)

```typescript
/**
 * Resize SVG by modifying width, height, and viewBox attributes
 */
export function resizeSVG(
  svgContent: string,
  targetWidth?: number,
  targetHeight?: number
): string {
  // Parse SVG (could use cheerio or svg-parser)
  const svgMatch = svgContent.match(/<svg[^>]*>/);
  if (!svgMatch) throw new Error('Invalid SVG');

  const svgTag = svgMatch[0];
  
  // Extract current dimensions
  const widthMatch = svgTag.match(/width=["']([^"']+)["']/);
  const heightMatch = svgTag.match(/height=["']([^"']+)["']/);
  const viewBoxMatch = svgTag.match(/viewBox=["']([^"']+)["']/);

  let newSvgTag = svgTag;

  // Set new dimensions
  if (targetWidth) {
    newSgTag = newSvgTag.replace(/width=["'][^"']*["']/, `width="${targetWidth}"`);
  }
  if (targetHeight) {
    newSvgTag = newSvgTag.replace(/height=["'][^"']*["']/, `height="${targetHeight}"`);
  }

  // Preserve aspect ratio via viewBox if only one dimension specified
  // ... (implementation details)

  return svgContent.replace(svgMatch[0], newSvgTag);
}
```

**3. Caching Layer** (`ai-diagram-maker-icons/lib/utils/resize-cache.ts`)

```typescript
import { LRUCache } from 'lru-cache';

const resizeCache = new LRUCache<string, string>({
  max: 1000,  // Store up to 1000 resized icons
  ttl: 1000 * 60 * 60 * 24 * 7,  // 7 days
  maxSize: 50 * 1024 * 1024,  // 50MB total
  sizeCalculation: (value) => value.length,
});

export function getCachedResizedIcon(key: string): string | undefined {
  return resizeCache.get(key);
}

export function cacheResizedIcon(key: string, svg: string): void {
  resizeCache.set(key, svg);
}
```

#### Pros
- ✅ **Independent sizing** - Icon size separate from node dimensions
- ✅ **Centralized control** - All icon manipulation in one service
- ✅ **Flexible** - Supports arbitrary dimensions
- ✅ **Cacheable** - Resized icons cached for performance

#### Cons
- ❌ **Significant development effort** - Requires new API, SVG parsing, caching
- ❌ **Infrastructure complexity** - Additional service to maintain
- ❌ **Performance overhead** - Initial fetch + resize + serve latency
- ❌ **CORS considerations** - May have cross-origin issues
- ❌ **Network dependency** - Requires connectivity to icon service
- ❌ **Storage requirements** - Need cache storage for resized icons
- ❌ **Potential CDN rate limits** - Fetching from upstream CDNs

#### When to Use
- When node dimension constraints are too restrictive
- When working with fixed-size diagrams requiring precise icon dimensions
- When labels and icons need independent sizing
- When you have development resources for maintenance

---

## Recommended Implementation Strategy

### Phase 1: Current State (Immediate) ⭐

**Use Option 1: Node dimension adjustment**

```d2
# Example: Workflow diagram with varying node sizes
Start: {
  shape: oval
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  style.fill: "#e1f5fe"
  width: 70
  height: 45
}

Process: {
  shape: rectangle
  icon: https://icons.terrastruct.com/arrows%2Flooping-arrows-2.svg
  style.fill: "#f3e5f5"
  width: 90
  height: 50
}

Decision: {
  shape: diamond
  icon: https://icons.terrastruct.com/azure%2FOther%20Category%20Service%20Icon%2FEducation.svg
  style.fill: "#fff3e0"
  width: 80
  height: 80
}

End: {
  shape: oval
  icon: https://icons.terrastruct.com/essentials%2F037-stop.svg
  style.fill: "#e8f5e8"
  width: 70
  height: 45
}
```

### Phase 2: Future Enhancement (Optional)

If user feedback indicates strong demand for independent icon sizing:

1. Implement Option 3 (Custom Resizing Service)
2. Add feature flag for gradual rollout
3. Monitor performance and cache hit rates
4. Gather user feedback

---

## Best Practices

### 1. Maintain Aspect Ratios

```d2
# Good - Maintains roughly 2:1 aspect ratio
Start: {
  width: 80
  height: 40
}

# Poor - Distorts the icon
Start: {
  width: 100
  height: 20
}
```

### 2. Use Consistent Sizing Within Diagram

```d2
# Good - Similar shapes have similar sizes
user.width: 60
database.width: 60
api.width: 60

# Poor - Inconsistent sizing confuses users
user.width: 100
database.width: 40
api.width: 200
```

### 3. Consider Shape Type

Different shapes need different dimensions:

```d2
# Oval/Circle - Square dimensions work well
start.shape: oval
start.width: 60
start.height: 60

# Rectangle - Wider than tall
process.shape: rectangle
process.width: 90
process.height: 50

# Diamond - Square dimensions
decision.shape: diamond
decision.width: 80
decision.height: 80
```

### 4. Test in Context

Always preview the full diagram to ensure icons are appropriately sized relative to:
- Other nodes
- Connection labels
- Container boundaries
- Export formats (SVG, PNG, Draw.io)

---

## Integration with ai-diagram-maker-icons

The `ai-diagram-maker-icons` service provides searchable icon URLs but does **not** currently support dynamic resizing.

### Current Flow

```
User Query → Icon Search API → Icon URL → D2 Diagram
                                           ↓
                                      Rendered with node dimensions
```

### Future Flow (if Option 3 implemented)

```
User Query → Icon Search API → Icon URL → Resize API (optional) → D2 Diagram
                                              ↓
                                      Custom-sized icon URL
```

---

## Performance Considerations

### Option 1 (Node Dimensions)
- **Render time**: No impact
- **Network**: No additional requests
- **Cache**: Standard icon caching applies

### Option 3 (Custom Resizing)
- **Render time**: +50-200ms initial request, <5ms cached
- **Network**: Additional API call per unique size
- **Cache**: Needs dedicated cache storage (~50MB recommended)
- **CDN usage**: One fetch per unique source icon

---

## Testing Guidelines

### Test Scenarios

```d2
# Test 1: Multiple sizes of same icon
small_icon: {
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  width: 40
  height: 25
}

medium_icon: {
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  width: 70
  height: 45
}

large_icon: {
  icon: https://icons.terrastruct.com/arrows%2Fplay-button.svg
  width: 100
  height: 60
}

# Test 2: Different shapes with icons
rect: {
  shape: rectangle
  icon: https://icons.terrastruct.com/arrows%2Flooping-arrows-2.svg
  width: 90
  height: 50
}

circle: {
  shape: circle
  icon: https://icons.terrastruct.com/arrows%2Flooping-arrows-2.svg
  width: 60
  height: 60
}
```

### Export Format Testing

Test each diagram with:
- SVG export
- PNG export (various aspect ratios)
- Draw.io export
- Different D2 themes

---

## Decision Matrix

| Criterion | Option 1 (Node Dims) | Option 3 (Resize API) |
|-----------|---------------------|----------------------|
| **Complexity** | Low | High |
| **Dev Time** | 0 hours | 40-60 hours |
| **Performance** | Excellent | Good (with cache) |
| **Flexibility** | Limited | High |
| **Maintenance** | None | Ongoing |
| **User Control** | Indirect | Direct |
| **Compatibility** | 100% | Dependent on service |

---

## Conclusion

**Current Recommendation**: Use **Option 1** (node dimension adjustment) for all icon sizing needs.

**Rationale**:
1. Native D2 support with zero implementation cost
2. Consistent behavior across all export formats
3. Excellent performance with no network overhead
4. Sufficient control for most use cases

**Future Consideration**: Implement **Option 3** only if:
- Strong user demand emerges
- Specific use cases require independent sizing
- Development resources are available for maintenance
- Performance and caching can be guaranteed

---

## References

- [D2 Language Documentation](https://d2lang.com/)
- [D2 Icon Property](https://d2lang.com/tour/icons)
- [ai-diagram-maker-icons API](d:\ai-diagram-maker\ai-diagram-maker-icons\docs\api.md)
- [Icon Search Implementation](d:\ai-diagram-maker\ai-diagram-maker-ui\src\lib\services\icon-search.ts)

---

**Last Updated**: February 5, 2026  
**Maintained By**: AI Diagram Maker Team  
**Status**: Active - Recommended approach is Option 1
