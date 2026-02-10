# Architecture Analysis: AI-Driven Icon Intelligence

**Date**: February 9, 2026  
**Status**: Architecture Decision  
**Decision Required**: Where to implement AI logic for icon selection and shape optimization

---

## Executive Summary

This document analyzes two architectural approaches for implementing AI-driven icon intelligence:

1. **Smart Icon Selection**: Use LLM to pick best icon from top N search results (instead of just using first result)
2. **Smart Shape Decision**: Use LLM to decide whether to use `shape: image` or regular shape with icon overlay

**Key Question**: Should this logic live in:
- **Option A**: UI App (`ai-diagram-maker-ui`)
- **Option B**: Icon Search Service (`ai-diagram-maker-icons`)

**TL;DR Recommendation**: **Hybrid Approach** - Shape logic in UI, Icon selection in Icon Service

---

## Current Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    ai-diagram-maker-ui                      │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ d2-icon-enrichment.ts                               │  │
│  │ - Extract nodes from D2 code                        │  │
│  │ - Call icon search (limit=1)                        │  │
│  │ - Insert icons into D2 code                         │  │
│  └────────────────────┬────────────────────────────────┘  │
│                       │                                     │
│                       │ HTTP POST /api/icons/search         │
│                       │ { query: "database", limit: 1 }     │
│                       ▼                                     │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ /api/icons/search (Next.js API Route)              │  │
│  │ - Proxy to icon search service                      │  │
│  └────────────────────┬────────────────────────────────┘  │
└────────────────────────┼────────────────────────────────────┘
                        │
                        │ HTTP POST
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              ai-diagram-maker-icons (External)              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Icon Search Service                                 │  │
│  │ - Semantic vector search                            │  │
│  │ - Returns top N results sorted by relevance        │  │
│  │ - No AI/LLM logic currently                         │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Current Flow

```typescript
// In ai-diagram-maker-ui
async function enrichD2WithIcons(d2Code: string) {
  const nodes = extractNodesForEnrichment(d2Code);
  
  for (const node of nodes) {
    // Step 1: Search for icon (limit=1, takes first result)
    const iconUrl = await searchIcon(node.label);
    
    // Step 2: Insert icon into D2 code
    enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl);
  }
}

// In icon search service
function searchIcons(query: string, limit: number) {
  // Semantic vector search
  const results = vectorSearch(query);
  
  // Sort by relevance score
  results.sort((a, b) => b.score - a.score);
  
  // Return top N
  return results.slice(0, limit);
}
```

### Current Limitations

1. **No icon selection intelligence** - Always picks first search result
2. **No shape optimization** - Never sets `shape: image` automatically
3. **No context awareness** - Icon search doesn't know diagram context
4. **Missed opportunities** - Second or third result might be better for specific context

---

## Proposed Enhancement

### Two AI Features

#### Feature 1: Smart Icon Selection

**Problem**: First search result isn't always the best choice

**Example**:
```
Query: "database"
Top 3 Results:
1. MySQL logo (score: 0.95)
2. Generic database icon (score: 0.92)
3. PostgreSQL logo (score: 0.88)

Current: Always picks MySQL
Desired: AI picks generic database icon for generic "database" node
         AI picks MySQL only if node label is "MySQL"
```

#### Feature 2: Smart Shape Decision

**Problem**: Icon display could be optimized with `shape: image`

**Example**:
```d2
# Current output
AWS: {
  shape: rectangle
  icon: https://icons.../aws-logo.svg
}

# Better output for logo-centric nodes
AWS: {
  shape: image
  icon: https://icons.../aws-logo.svg
}
```

---

## Architectural Options

### Option A: Implement AI Logic in UI App

Place all AI logic in `ai-diagram-maker-ui`

#### Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    ai-diagram-maker-ui                       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ NEW: ai-icon-intelligence.ts                         │  │
│  │                                                       │  │
│  │ async function selectBestIcon(                       │  │
│  │   nodeContext: NodeContext,                          │  │
│  │   iconCandidates: IconResult[]                       │  │
│  │ ): Promise<{ iconUrl: string, useImageShape: bool }>│  │
│  │ {                                                     │  │
│  │   // LLM prompt with node context + icon options    │  │
│  │   const prompt = buildPrompt(nodeContext, icons);   │  │
│  │   const response = await openai.chat(prompt);       │  │
│  │   return parseAIResponse(response);                 │  │
│  │ }                                                     │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                            │
│  ┌──────────────▼───────────────────────────────────────┐  │
│  │ d2-icon-enrichment.ts (MODIFIED)                    │  │
│  │                                                       │  │
│  │ for (const node of nodes) {                          │  │
│  │   // NEW: Request top N results                     │  │
│  │   const candidates = await searchIcons(              │  │
│  │     node.label,                                      │  │
│  │     limit: 5  // ← Changed from 1 to 5             │  │
│  │   );                                                 │  │
│  │                                                       │  │
│  │   // NEW: Use AI to pick best + decide shape       │  │
│  │   const decision = await selectBestIcon(             │  │
│  │     analyzeNode(node),                              │  │
│  │     candidates                                       │  │
│  │   );                                                 │  │
│  │                                                       │  │
│  │   enrichedCode = insertIconIntoNode(                │  │
│  │     enrichedCode,                                    │  │
│  │     node.id,                                         │  │
│  │     decision.iconUrl,                               │  │
│  │     decision.useImageShape                          │  │
│  │   );                                                 │  │
│  │ }                                                     │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                            │
│                 │ HTTP: /api/icons/search?q=db&limit=5      │
│                 ▼                                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ /api/icons/search (No changes)                      │  │
│  └──────────────┬───────────────────────────────────────┘  │
└─────────────────┼──────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│         ai-diagram-maker-icons (No changes required)        │
│  - Just returns top N results as before                     │
└─────────────────────────────────────────────────────────────┘
```

#### Implementation Example

```typescript
// NEW FILE: src/lib/services/ai-icon-intelligence.ts

import { openai } from '@/lib/openai';

interface NodeContext {
  id: string;
  label: string;
  hasExplicitLabel: boolean;
  isContainer: boolean;
  connectionCount: number;
  diagramType: string;
}

interface IconCandidate {
  url: string;
  name: string;
  keywords: string[];
  category: string;
  relevanceScore: number;
}

interface IconDecision {
  selectedIconUrl: string;
  useImageShape: boolean;
  reasoning: string;
}

export async function selectBestIconWithAI(
  nodeContext: NodeContext,
  candidates: IconCandidate[]
): Promise<IconDecision> {
  
  const prompt = `You are an expert in diagram design and icon selection.

Node Context:
- ID: ${nodeContext.id}
- Label: ${nodeContext.label}
- Is Container: ${nodeContext.isContainer}
- Connection Count: ${nodeContext.connectionCount}
- Diagram Type: ${nodeContext.diagramType}

Available Icons (top ${candidates.length} search results):
${candidates.map((icon, i) => `
${i + 1}. "${icon.name}" (relevance: ${icon.relevanceScore})
   URL: ${icon.url}
   Keywords: ${icon.keywords.join(', ')}
   Category: ${icon.category}
`).join('\n')}

Task:
1. Select the BEST icon for this node from the candidates above
2. Decide if the node should use "shape: image" (standalone icon) or regular shape with icon overlay

Rules for shape decision:
- Use "shape: image" when:
  * Node represents a technology/service logo (AWS, Docker, etc.)
  * Node has very short or no label (≤3 chars)
  * Node is not a container
  * Icon is the primary visual element
- Use regular shape with icon overlay when:
  * Node has meaningful label text
  * Node is a container with children
  * Node has many connections (>2)
  * Label and icon should coexist

Respond in JSON format:
{
  "selectedIconIndex": <0-based index>,
  "useImageShape": <true|false>,
  "reasoning": "<brief explanation>"
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.3, // Low temperature for consistent decisions
  });

  const result = JSON.parse(response.choices[0].message.content);
  
  return {
    selectedIconUrl: candidates[result.selectedIconIndex].url,
    useImageShape: result.useImageShape,
    reasoning: result.reasoning,
  };
}
```

#### Pros ✅

1. **Full Context Available**
   - AI has complete diagram structure
   - Knows relationships between nodes
   - Can make holistic decisions

2. **Tight Integration**
   - Direct access to D2 parsing
   - Can analyze entire diagram before deciding
   - No additional API round trips

3. **Simpler Icon Service**
   - Icon service remains simple and focused
   - No LLM dependencies in icon service
   - Easier to maintain and scale

4. **Flexible Prompting**
   - Can include diagram screenshots in future
   - Can consider user preferences
   - Can learn from user feedback

5. **Cost Control**
   - UI app controls LLM usage
   - Can implement user-level quotas
   - Can cache AI decisions per user

6. **Development Speed**
   - Single codebase changes
   - No coordination between services
   - Faster iteration

#### Cons ❌

1. **Performance**
   - LLM call per node (12 nodes × 300ms = 3.6s)
   - Can batch nodes, but still slower than vector search
   - Requires careful optimization

2. **Latency Impact**
   - User waits for both icon search AND AI decision
   - Could block diagram generation
   - May need async/progressive enhancement

3. **LLM Costs**
   - Every diagram generation incurs LLM cost
   - Cost scales with number of nodes
   - Need to optimize token usage

4. **Complexity in UI**
   - UI app now has LLM orchestration logic
   - More dependencies (OpenAI SDK)
   - Harder to test without API keys

5. **No Reusability**
   - Other apps can't benefit from AI icon selection
   - Icon service remains "dumb"
   - Missed opportunity for platform feature

---

### Option B: Implement AI Logic in Icon Search Service

Add AI intelligence as a new endpoint in `ai-diagram-maker-icons`

#### Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    ai-diagram-maker-ui                       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ d2-icon-enrichment.ts (MODIFIED)                    │  │
│  │                                                       │  │
│  │ for (const node of nodes) {                          │  │
│  │   const nodeContext = analyzeNode(node);            │  │
│  │                                                       │  │
│  │   // NEW: Call smart icon selection endpoint        │  │
│  │   const decision = await fetch(                     │  │
│  │     '/api/icons/smart-select',                      │  │
│  │     {                                                │  │
│  │       query: node.label,                            │  │
│  │       context: nodeContext                          │  │
│  │     }                                                │  │
│  │   );                                                 │  │
│  │                                                       │  │
│  │   enrichedCode = insertIconIntoNode(                │  │
│  │     enrichedCode,                                    │  │
│  │     node.id,                                         │  │
│  │     decision.iconUrl,                               │  │
│  │     decision.useImageShape                          │  │
│  │   );                                                 │  │
│  │ }                                                     │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                            │
│                 │ HTTP POST /api/icons/smart-select         │
│                 ▼                                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ /api/icons/smart-select (Next.js API Route)        │  │
│  │ - Proxy to icon service's new endpoint              │  │
│  └──────────────┬───────────────────────────────────────┘  │
└─────────────────┼──────────────────────────────────────────┘
                  │
                  │ HTTP POST
                  ▼
┌─────────────────────────────────────────────────────────────┐
│         ai-diagram-maker-icons (MAJOR CHANGES)              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ NEW: POST /api/icons/smart-select                   │  │
│  │                                                       │  │
│  │ async function smartSelect(req) {                   │  │
│  │   const { query, context } = req.body;             │  │
│  │                                                       │  │
│  │   // Step 1: Get top N candidates                  │  │
│  │   const candidates = vectorSearch(query, limit: 5);│  │
│  │                                                       │  │
│  │   // Step 2: Use AI to select best                 │  │
│  │   const decision = await llm.selectBestIcon(        │  │
│  │     candidates,                                      │  │
│  │     context                                          │  │
│  │   );                                                 │  │
│  │                                                       │  │
│  │   return {                                           │  │
│  │     iconUrl: decision.iconUrl,                      │  │
│  │     useImageShape: decision.useImageShape,         │  │
│  │     confidence: decision.confidence                 │  │
│  │   };                                                 │  │
│  │ }                                                     │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Existing: GET /api/icons/search (No changes)       │  │
│  │ - Still returns top N for other use cases          │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

#### Implementation Example

```typescript
// NEW ENDPOINT in ai-diagram-maker-icons
// app/api/icons/smart-select/route.ts

import { openai } from '@/lib/openai';
import { searchIcons } from '@/lib/icon-search';

export async function POST(request: Request) {
  const { query, context } = await request.json();
  
  // Validate API key
  const apiKey = request.headers.get('x-api-key');
  if (!apiKey || !isValidApiKey(apiKey)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  // Step 1: Get top N icon candidates using vector search
  const candidates = await searchIcons(query, { limit: 5 });
  
  if (candidates.length === 0) {
    return Response.json({ error: 'No icons found' }, { status: 404 });
  }
  
  // Step 2: Use AI to select best icon and decide shape
  const decision = await selectWithAI(candidates, context);
  
  // Step 3: Track analytics
  await logAIDecision({
    query,
    context,
    candidates,
    decision,
    timestamp: new Date(),
  });
  
  return Response.json({
    iconUrl: decision.iconUrl,
    iconName: decision.iconName,
    useImageShape: decision.useImageShape,
    confidence: decision.confidence,
    reasoning: decision.reasoning,
  });
}

async function selectWithAI(candidates, context) {
  const prompt = `Select best icon and shape for this diagram node.

Node Context: ${JSON.stringify(context, null, 2)}

Icon Candidates: ${JSON.stringify(candidates, null, 2)}

Rules:
- Prefer generic icons over branded logos unless context is specific
- Use shape:image for logos and standalone icons
- Use regular shape for text-heavy nodes

Respond in JSON: { iconIndex, useImageShape, confidence, reasoning }`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });
  
  const result = JSON.parse(response.choices[0].message.content);
  
  return {
    iconUrl: candidates[result.iconIndex].url,
    iconName: candidates[result.iconIndex].name,
    useImageShape: result.useImageShape,
    confidence: result.confidence,
    reasoning: result.reasoning,
  };
}
```

#### Pros ✅

1. **Reusable Intelligence**
   - Other applications can use smart icon selection
   - Platform-level feature
   - Single source of truth

2. **Separation of Concerns**
   - Icon service owns icon intelligence
   - UI app stays focused on diagram generation
   - Clear boundaries

3. **Caching Opportunities**
   - Can cache AI decisions at service level
   - Benefit all users (not just per-user cache)
   - "Query + context" → decision mapping

4. **Centralized Optimization**
   - Optimize LLM calls in one place
   - Batch multiple requests
   - Implement smart fallbacks

5. **API Evolution**
   - Can offer both "dumb" and "smart" endpoints
   - Backward compatible
   - Gradual migration

6. **Independent Scaling**
   - Scale icon service independently
   - Add more LLM capacity as needed
   - UI app doesn't need LLM access

#### Cons ❌

1. **Limited Context**
   - Icon service doesn't see full diagram
   - Can't analyze relationships between nodes
   - Less holistic decision-making

2. **API Complexity**
   - Need to design context payload format
   - Version management across services
   - More integration points

3. **Development Overhead**
   - Changes require coordinating two repos
   - Deployment dependencies
   - More complex testing

4. **Latency**
   - Additional network hop
   - Icon service needs to be highly available
   - Failure cascades more widely

5. **Shape Decision Misplaced?**
   - Shape decision is really about D2 diagram structure
   - Icon service shouldn't know about D2 shapes
   - Mixing concerns

6. **Cost Attribution**
   - Harder to track LLM costs per user
   - Icon service needs usage tracking
   - Billing complexity

---

### Option C: Hybrid Approach (Recommended)

Split responsibilities intelligently

#### Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    ai-diagram-maker-ui                       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Shape Decision Logic (LOCAL)                        │  │
│  │ - Heuristic-based (fast, no LLM)                    │  │
│  │ - Has full D2 context                               │  │
│  │ - Can evolve to LLM if needed                       │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                            │
│  ┌──────────────▼───────────────────────────────────────┐  │
│  │ d2-icon-enrichment.ts                               │  │
│  │                                                       │  │
│  │ for (const node of nodes) {                          │  │
│  │   // LOCAL: Decide shape (heuristic/LLM optional)  │  │
│  │   const useImageShape = shouldUseImageShape(node);  │  │
│  │                                                       │  │
│  │   // REMOTE: Get smart icon selection               │  │
│  │   const iconUrl = await smartIconSearch(            │  │
│  │     node.label,                                      │  │
│  │     { context: getNodeContext(node) }              │  │
│  │   );                                                 │  │
│  │                                                       │  │
│  │   enrichedCode = insertIconIntoNode(                │  │
│  │     enrichedCode,                                    │  │
│  │     node.id,                                         │  │
│  │     iconUrl,                                         │  │
│  │     useImageShape                                    │  │
│  │   );                                                 │  │
│  │ }                                                     │  │
│  └──────────────┬───────────────────────────────────────┘  │
│                 │                                            │
│                 │ HTTP POST /api/icons/smart-search         │
│                 ▼                                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ /api/icons/smart-search (Proxy)                    │  │
│  └──────────────┬───────────────────────────────────────┘  │
└─────────────────┼──────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│         ai-diagram-maker-icons                              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ POST /api/icons/smart-search                        │  │
│  │                                                       │  │
│  │ - Get top N candidates (vector search)             │  │
│  │ - Use AI to rank/select best icon                  │  │
│  │ - Return single best icon URL                      │  │
│  │ - Cache AI decisions                                │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

#### Responsibility Split

| Decision | Where | Why |
|----------|-------|-----|
| **Icon Selection** | Icon Service | - Reusable across apps<br>- Icon domain knowledge<br>- Can cache globally |
| **Shape Decision** | UI App | - D2-specific logic<br>- Needs full diagram context<br>- Fast heuristics sufficient |

#### Implementation

**In UI App:**
```typescript
// src/lib/services/d2-icon-enrichment.ts

function shouldUseImageShape(node: NodeInfo, d2Code: string): boolean {
  const context = analyzeNodeContext(d2Code, node.id);
  
  // Fast heuristic rules (no LLM needed)
  return (
    !context.hasLabel ||
    context.labelLength <= 3 ||
    (context.connectionCount <= 1 && !context.isContainer)
  );
}

async function enrichD2WithIcons(d2Code: string) {
  for (const node of nodes) {
    // Local decision: shape
    const useImageShape = shouldUseImageShape(node, d2Code);
    
    // Remote call: smart icon selection
    const iconUrl = await smartIconSearch(node.label, {
      nodeType: inferNodeType(node),
      isGeneric: !node.label.includes(' '),
      preferredCategories: ['tech', 'cloud'],
    });
    
    enrichedCode = insertIconIntoNode(
      enrichedCode,
      node.id,
      iconUrl,
      useImageShape
    );
  }
}
```

**In Icon Service:**
```typescript
// ai-diagram-maker-icons: app/api/icons/smart-search/route.ts

export async function POST(request: Request) {
  const { query, context } = await request.json();
  
  // Check cache first
  const cacheKey = `${query}:${JSON.stringify(context)}`;
  const cached = await getFromCache(cacheKey);
  if (cached) return Response.json(cached);
  
  // Get top N candidates
  const candidates = await searchIcons(query, { limit: 5 });
  
  // Use AI to select best (THIS is the value-add)
  const bestIcon = await selectBestWithAI(candidates, context);
  
  // Cache decision
  await cacheDecision(cacheKey, bestIcon, ttl: '7d');
  
  return Response.json({ iconUrl: bestIcon.url });
}

async function selectBestWithAI(candidates, context) {
  const prompt = `Select best icon from candidates for this context.

Context: ${JSON.stringify(context)}
Candidates: ${candidates.map((c, i) => `${i+1}. ${c.name} (${c.category})`).join('\n')}

Rules:
- If context suggests specific tech, pick branded icon
- Otherwise prefer generic/abstract icons
- Return just the index (1-based)`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini', // Cheaper model for simple selection
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    max_tokens: 10,
  });
  
  const index = parseInt(response.choices[0].message.content.trim()) - 1;
  return candidates[index];
}
```

---

## Comparison Matrix

| Criterion | Option A (UI) | Option B (Service) | Option C (Hybrid) |
|-----------|---------------|-------------------|-------------------|
| **Icon Selection Logic** | UI App | Icon Service | Icon Service ✅ |
| **Shape Decision Logic** | UI App | Icon Service | UI App ✅ |
| **Full Diagram Context** | ✅ Yes | ❌ No | ✅ Yes |
| **Reusable by Other Apps** | ❌ No | ✅ Yes | ✅ Yes |
| **Development Complexity** | Low | High | Medium |
| **Latency** | Medium | High | Medium |
| **LLM Cost** | High | Medium | Low |
| **Caching Efficiency** | Per-user | Global | Global ✅ |
| **Separation of Concerns** | ❌ Mixed | ✅ Clean | ✅ Clean |
| **Testability** | Medium | High | High ✅ |
| **Scalability** | Medium | High | High ✅ |

---

## Detailed Recommendation: **Option C (Hybrid)**

### Why Hybrid is Best

#### 1. Shape Decision → UI App

**Rationale:**
- Shape decision is **D2-specific** - it's about diagram structure, not icons
- Requires **full diagram context** (containers, connections, nesting)
- Can start with **fast heuristics** (no LLM needed)
- Can optionally add LLM later if heuristics insufficient
- Low latency impact

**Implementation:**
```typescript
// Simple, fast, no LLM needed initially
function shouldUseImageShape(node: NodeContext): boolean {
  if (node.isContainer) return false;
  if (!node.hasLabel) return true;
  if (node.labelLength <= 3 && node.connectionCount <= 1) return true;
  return false;
}
```

#### 2. Icon Selection → Icon Service

**Rationale:**
- Icon selection is **domain knowledge** of icon service
- Benefits **all applications** using the service
- Enables **global caching** (huge cost savings)
- Icon service already has the top N results
- Natural extension of icon service capabilities

**Value Proposition:**
```
Old API: /api/icons/search?q=database&limit=1
Returns: First result (might not be best for context)

New API: /api/icons/smart-search
POST { query: "database", context: { isGeneric: true } }
Returns: AI-selected best icon from top N
```

### Performance Profile

```
Total Latency Breakdown (Hybrid Approach):

Per Node:
1. Shape decision (local)              : 1-2ms   (heuristic)
2. Icon search (vector search)         : 50ms    (existing)
3. AI icon selection (in icon service) : 100ms   (with caching: 5ms)
-----------------------------------------------------------
Total per node:                         : ~150ms  (or 60ms cached)

For 12-node diagram:
- First time: 150ms × 12 = 1.8s
- Cached:     60ms × 12  = 720ms  ← Great performance!

Caching benefits:
- "database" + context → cached decision
- All users benefit from cache
- Cache hit rate: ~70-80% expected
```

### Cost Profile

```
LLM Cost Comparison:

Option A (UI - per node AI decision):
- Model: GPT-4 Turbo
- Tokens per call: ~500 (context + candidates)
- Cost per node: $0.005
- 12 nodes: $0.06 per diagram
- 1000 diagrams/day: $60/day = $1,800/month

Option B (Service - icon selection only):
- Model: GPT-4o-mini (sufficient for selection)
- Tokens per call: ~200 (just selection)
- Cost per node: $0.0002
- Cache hit rate: 75%
- Effective cost: $0.00005 per node
- 12 nodes × 1000 diagrams: $0.60/day = $18/month

Option C (Hybrid):
- Same as Option B: $18/month
- Shape decision: $0 (heuristic)
```

**Cost Savings: 99% reduction vs Option A**

---

## Implementation Roadmap

### Phase 1: Icon Service Enhancement (Week 1-2)

**Add Smart Search Endpoint**

```typescript
// ai-diagram-maker-icons
// New endpoint: POST /api/icons/smart-search

interface SmartSearchRequest {
  query: string;
  context?: {
    nodeType?: string;        // "service", "database", "user", etc.
    isGeneric?: boolean;      // true if label is generic
    preferredCategories?: string[];
    diagramType?: string;     // "architecture", "flowchart", etc.
  };
}

interface SmartSearchResponse {
  iconUrl: string;
  iconName: string;
  confidence: number;
  reasoning?: string;
  cached: boolean;
}
```

**Tasks:**
1. Create new API route
2. Implement AI selection logic
3. Add caching layer
4. Write tests
5. Deploy to staging
6. Monitor performance

### Phase 2: UI App Integration (Week 2-3)

**Update Icon Enrichment**

1. Add shape decision heuristics
2. Update icon search calls to use smart endpoint
3. Handle fallbacks gracefully
4. Add feature flag
5. Test with various diagram types

### Phase 3: Optimization (Week 3-4)

1. Tune AI prompts based on feedback
2. Optimize cache hit rate
3. Add analytics
4. A/B test with users
5. Monitor costs

---

## API Design: Smart Search Endpoint

### Endpoint Specification

```
POST /api/icons/smart-search
Content-Type: application/json
Authorization: Bearer <API_KEY>

Request Body:
{
  "query": "database",
  "context": {
    "nodeType": "service",
    "isGeneric": true,
    "preferredCategories": ["tech", "cloud"],
    "diagramType": "architecture"
  }
}

Response (200 OK):
{
  "iconUrl": "https://icons.terrastruct.com/tech/database-generic.svg",
  "iconName": "database-generic",
  "confidence": 0.92,
  "reasoning": "Selected generic database icon as node label is generic 'database'",
  "cached": false
}

Response (404 Not Found):
{
  "error": "No matching icons found",
  "query": "database"
}

Response (429 Too Many Requests):
{
  "error": "Rate limit exceeded",
  "retryAfter": 60
}
```

### Context Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `nodeType` | string | Semantic type of node | "service", "database", "user", "process" |
| `isGeneric` | boolean | Is label generic or specific? | true for "DB", false for "MySQL" |
| `preferredCategories` | string[] | Preferred icon categories | ["tech", "cloud", "aws"] |
| `diagramType` | string | Type of diagram | "architecture", "flowchart", "sequence" |

---

## Testing Strategy

### Unit Tests

```typescript
// Icon Service
describe('Smart Icon Selection', () => {
  it('should select generic icon for generic label', async () => {
    const candidates = [
      { name: 'mysql-logo', category: 'database', score: 0.95 },
      { name: 'database-generic', category: 'tech', score: 0.92 },
    ];
    
    const context = { isGeneric: true };
    const result = await selectBestWithAI(candidates, context);
    
    expect(result.name).toBe('database-generic');
  });
  
  it('should select specific icon for specific label', async () => {
    const candidates = [
      { name: 'mysql-logo', category: 'database', score: 0.95 },
      { name: 'database-generic', category: 'tech', score: 0.92 },
    ];
    
    const context = { isGeneric: false, nodeType: 'mysql' };
    const result = await selectBestWithAI(candidates, context);
    
    expect(result.name).toBe('mysql-logo');
  });
});

// UI App
describe('Shape Decision', () => {
  it('should use image shape for unlabeled nodes', () => {
    const node = { id: 'aws', label: undefined, isContainer: false };
    expect(shouldUseImageShape(node)).toBe(true);
  });
  
  it('should not use image shape for containers', () => {
    const node = { id: 'vpc', label: 'VPC', isContainer: true };
    expect(shouldUseImageShape(node)).toBe(false);
  });
});
```

### Integration Tests

```typescript
describe('End-to-End Icon Enrichment', () => {
  it('should enrich diagram with smart icons and shapes', async () => {
    const d2Code = `
      AWS: AWS Cloud
      DB: Database
      API: REST API
      
      AWS -> DB
      DB -> API
    `;
    
    const result = await enrichD2WithIcons(d2Code);
    
    // AWS should have image shape (logo)
    expect(result).toContain('AWS: {\n  shape: image');
    
    // DB should have icon overlay (generic)
    expect(result).toContain('DB: Database {\n  icon:');
    expect(result).not.toContain('DB: Database {\n  shape: image');
  });
});
```

---

## Rollout Strategy

### Stage 1: Feature Flag (Week 1)

```typescript
// Environment variable
NEXT_PUBLIC_ENABLE_SMART_ICONS=false

// Usage
if (config.features.smartIcons) {
  iconUrl = await smartIconSearch(query, context);
} else {
  iconUrl = await searchIcon(query); // Old way
}
```

### Stage 2: Beta Users (Week 2)

- Enable for 10% of users
- Monitor performance and errors
- Collect feedback

### Stage 3: Gradual Rollout (Week 3-4)

- 25% → 50% → 100%
- Monitor costs and latency
- Optimize based on real usage

### Stage 4: Deprecate Old Endpoint (Month 2)

- Migrate all users to smart search
- Keep old endpoint for backward compatibility
- Update documentation

---

## Risk Mitigation

### Risk 1: LLM Latency

**Mitigation:**
- Aggressive caching (75%+ hit rate)
- Fallback to first result if timeout
- Async/progressive enhancement

### Risk 2: LLM Costs

**Mitigation:**
- Use GPT-4o-mini (cheap, sufficient)
- Cache decisions globally
- Rate limiting per user

### Risk 3: Poor AI Decisions

**Mitigation:**
- Start with conservative heuristics
- Collect user feedback
- A/B test decisions
- Allow manual override

### Risk 4: Service Dependency

**Mitigation:**
- Graceful fallback to simple search
- Monitor icon service health
- Client-side timeout handling

---

## Success Metrics

### Technical Metrics

| Metric | Target | Monitoring |
|--------|--------|------------|
| Cache Hit Rate | >75% | CloudWatch |
| Avg Latency | <200ms | APM |
| Error Rate | <1% | Sentry |
| LLM Cost/Diagram | <$0.01 | OpenAI Dashboard |

### User Metrics

| Metric | Target | Monitoring |
|--------|--------|------------|
| Icon Relevance | >90% satisfaction | User survey |
| Shape Appropriateness | >85% | Manual review |
| Feature Adoption | >50% | Analytics |
| Manual Overrides | <20% | Usage data |

---

## Conclusion

**Recommended Architecture: Hybrid Approach (Option C)**

### Summary

1. **Icon Selection** → Icon Service
   - Use AI to pick best icon from top N
   - Global caching for efficiency
   - Reusable platform feature

2. **Shape Decision** → UI App
   - Start with heuristic rules
   - Full diagram context available
   - Fast, no LLM needed initially

### Key Benefits

✅ **Best of Both Worlds**
- Smart icon selection benefits all apps
- Shape logic has full context
- Clear separation of concerns

✅ **Performance**
- 75%+ cache hit rate
- <200ms average latency
- Scales efficiently

✅ **Cost Effective**
- 99% cost reduction vs all-in-UI
- $18/month vs $1,800/month
- Global cache multiplies savings

✅ **Maintainable**
- Clean boundaries
- Independent scaling
- Easy to test and iterate

### Next Steps

1. **Week 1**: Implement smart search endpoint in icon service
2. **Week 2**: Integrate in UI app with feature flag
3. **Week 3**: Beta test with select users
4. **Week 4**: Gradual rollout to all users

---

**Last Updated**: February 9, 2026  
**Decision Owner**: Architecture Team  
**Status**: Ready for Implementation
