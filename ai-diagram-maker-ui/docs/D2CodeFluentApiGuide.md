# D2Code Fluent API Guide

> `src/lib/d2-document/` — line-aware D2 source manipulation without regex.

---

## Overview

`D2Code` provides a fluent, selector-based API for reading and modifying D2 source code. The workflow is always:

```
parse → select → read/write → serialize
```

```typescript
import { D2Code } from '@/lib/d2-document';

const d2 = D2Code.parse(source);         // parse
const sel = d2.node("myNode");           // select
sel.set("style.fill", "#FF0000");        // write
const result = d2.toString();            // serialize
```

The source is stored as a **shared mutable line array**. All selectors operate on the same array, so mutations are immediately visible everywhere — no need to re-parse after each edit.

---

## Entry Point: `D2Code.parse()`

```typescript
static parse(source: string): D2Code
```

Parses a D2 source string into a `D2Code` document.

```typescript
const d2 = D2Code.parse(`
myNode: My Label {
  shape: rectangle
  style.fill: "#1E3A5F"
}

a -> b: uses
`);
```

---

## Selectors

Three methods create selectors. All return a `D2SelectorInterface` with the same `get / set / remove` API.

### `d2.node(id)` — by node ID

```typescript
d2.node(id: string): D2SelectorInterface
```

Finds a node declaration by its ID. Supports:
- Simple IDs: `"myNode"`, `"Start"`, `"ec2"`
- Dotted paths (nested/system architecture nodes): `"aws_cloud.vpc.ec2"`

```typescript
d2.node("myNode").get("style.fill");
d2.node("aws_cloud.vpc.ec2").set("style.fill", "#EEE");
```

If the node is **not found**, returns a no-op sentinel selector. `exists()` returns `false`, all `get()` return `null`, all `set()`/`remove()` are silent no-ops.

### `d2.edge(id)` — by edge pattern

```typescript
d2.edge(id: string): D2SelectorInterface
```

Finds an edge by its arrow pattern string. Supports all D2 arrow types:

| Pattern | Arrow type |
|---------|-----------|
| `"a -> b"` | Forward arrow |
| `"a <- b"` | Backward arrow |
| `"a <-> b"` | Bidirectional |
| `"a -- b"` | Undirected |
| `"a --> b"` | Long forward arrow |

```typescript
d2.edge("a -> b").get("label");
d2.edge("a -> b").set("style.stroke", "#333");
d2.edge("auth -- rules").set("style.stroke-dash", "3");
```

### `d2.at(startLine, endLine)` — by line range

```typescript
d2.at(startLine: number, endLine: number): D2SelectorInterface
```

Creates a selector directly from a line range. Always `exists() === true` — no searching.

This is the **primary bridge to the existing widget panel**, which already computes `{ startLine, endLine }` via `useD2ElementParser`:

```typescript
// Widget panel pattern
const d2 = D2Code.parse(d2Code);
const sel = d2.at(blockInfo.startLine, blockInfo.endLine);

sel.get("style.fill");     // read current value
sel.set("style.fill", newColor);  // write new value
onCodeUpdate(d2.toString());
```

---

## Selector Operations: `get / set / remove`

### `selector.get(property)`

```typescript
get(property: string): string | null
```

Reads a property value from the element's block. Returns the raw value string (quotes stripped), or `null` if the property doesn't exist.

**Property names** follow D2 key syntax exactly:

```typescript
sel.get("style.fill")        // "#1E3A5F"
sel.get("style.stroke")      // "#60A5FA"
sel.get("style.stroke-width") // "2"
sel.get("style.font-color")  // "#F1F5F9"
sel.get("shape")             // "rectangle"
sel.get("icon")              // "https://icons.example.com/aws.svg"
sel.get("label")             // "My Node" (also checks inline label)
sel.get("near")              // "top-center"
```

### `selector.set(property, value)`

```typescript
set(property: string, value: string): void
```

Writes a property value. Three behaviors depending on the source:

1. **Property already exists** — value is replaced in-place on its line, preserving indentation.
2. **Property doesn't exist, block exists** — a new line is inserted before the closing `}`, with matching indentation.
3. **No block** — the single-line declaration is expanded into a multi-line block.

```typescript
// Replace existing
sel.set("style.fill", "#FF0000");      // in-place replacement

// Add to existing block
sel.set("icon", "https://cdn.example.com/icon.svg");  // new line before }

// Expand single line: "myNode: Label" → "myNode: Label {\n  icon: "..."\n}"
sel.set("icon", "https://cdn.example.com/icon.svg");
```

**Quoting:** `icon` and `label` properties are automatically quoted. Hex colors and keywords (`rectangle`, `true`, etc.) are unquoted.

### `selector.remove(property)`

```typescript
remove(property: string): void
```

Removes the line containing the property from the block. Silent no-op if the property doesn't exist.

```typescript
sel.remove("icon");
sel.remove("style.fill");
```

### `selector.exists()`

```typescript
exists(): boolean
```

Returns `false` only for a selector created by `d2.node("nonexistent")` or `d2.edge("x -> y")` when no match was found. Always `true` for `d2.at()`.

```typescript
const sel = d2.node("mightNotExist");
if (sel.exists()) {
  sel.set("style.fill", "#FF0000");
}
```

### `selector.getRange()`

```typescript
getRange(): LineRange  // { startLine: number, endLine: number }
```

Returns the underlying line range. Useful for debugging or interoperating with the existing `generateUpdatedD2Code()` pipeline.

---

## Bulk Operation: `d2.replaceValues()`

```typescript
replaceValues(replacements: Record<string, string>): void
```

Replaces style property values across the **entire document**. Only affects lines that are style properties (`style.fill:`, `style.stroke:`, `fill:`, `stroke:`, `font-color:`) — hex values in URLs, labels, and comments are never touched.

```typescript
d2.replaceValues({
  "#1E3A5F": "#FF0000",   // primary fill dark → red
  "#60A5FA": "#BB3333",   // primary stroke dark → dark red
  "#0F172A": "#1A1A2E",   // canvas bg dark → custom
});
```

Color matching is **case-insensitive**: `"#1e3a5f"` matches `"#1E3A5F"`.

---

## Serialization: `d2.toString()`

```typescript
toString(): string
```

Joins the (possibly modified) line array back into a string. Only lines that were explicitly changed differ from the original — all whitespace, comments, and formatting outside of touched properties is preserved exactly.

```typescript
const result = d2.toString();
onCodeUpdate(result);
```

---

## Full Examples

### Example 1: Change a node's color (standalone)

```typescript
import { D2Code } from '@/lib/d2-document';

const source = `
Start: Begin Process {
  shape: oval
  style.fill: "#DBEAFE"
  style.stroke: "#3B82F6"
}
`;

const d2 = D2Code.parse(source);
d2.node("Start").set("style.fill", "#FF0000");
d2.node("Start").set("style.stroke", "#CC0000");
const updated = d2.toString();
```

Result:
```
Start: Begin Process {
  shape: oval
  style.fill: #FF0000
  style.stroke: #CC0000
}
```

### Example 2: Add an icon to a node that has no block

```typescript
const source = `myNode: My Service`;

const d2 = D2Code.parse(source);
d2.node("myNode").set("icon", "https://cdn.example.com/service.svg");
const updated = d2.toString();
```

Result:
```
myNode: My Service {
  icon: "https://cdn.example.com/service.svg"
}
```

### Example 3: Remove an icon and reset shape

```typescript
const d2 = D2Code.parse(source);
const node = d2.node("myNode");

node.remove("icon");
if (node.get("shape") === "image") {
  node.set("shape", "rectangle");
}

const updated = d2.toString();
```

### Example 4: Edit an edge's label and style

```typescript
const d2 = D2Code.parse(source);

const edge = d2.edge("auth -> database");
edge.set("label", "queries");
edge.set("style.stroke", "#FF6600");
edge.set("style.stroke-dash", "3");

const updated = d2.toString();
```

### Example 5: Widget panel integration via line range

```typescript
// In the widget panel save handler
const d2 = D2Code.parse(d2Code);
const sel = d2.at(blockInfo.startLine, blockInfo.endLine);

// Apply only the changed properties
sel.set("style.fill", updatedNode.style?.fill ?? "");
sel.set("style.stroke", updatedNode.style?.stroke ?? "");

onCodeUpdate(d2.toString());
```

### Example 6: System architecture nested node

```typescript
const d2 = D2Code.parse(source);

// Walks the hierarchy: finds "aws_cloud" block,
// then within it finds "vpc", then within that finds "ec2"
d2.node("aws_cloud.vpc.ec2").set("style.fill", "#E3F2FD");
d2.node("aws_cloud.vpc.ec2").set("icon", "https://cdn.example.com/ec2.svg");

const updated = d2.toString();
```

### Example 7: Color theme replacement (Phase 4)

```typescript
import { D2Code } from '@/lib/d2-document';

const d2 = D2Code.parse(d2Code);
d2.replaceValues({
  // old palette → new palette (semantic role by role)
  "#DBEAFE": "#CCFBF1",   // primaryFill light
  "#3B82F6": "#0D9488",   // primaryStroke light
  "#E0F2FE": "#CFFAFE",   // secondaryFill light
  // ...all 14 tokens
});
const updated = d2.toString();
```

In practice, use the `reapplyColorTheme()` helper from `d2-theme-applicator.ts` which builds this map automatically from the theme config:

```typescript
import { reapplyColorTheme } from '@/lib/d2-theme-applicator';
import { getThemeById } from '@/config/color-themes';

const palette = getThemeById('ocean-teal').light;
const updated = reapplyColorTheme(d2Code, palette);
```

### Example 8: Conditional check with exists()

```typescript
const d2 = D2Code.parse(source);
const node = d2.node(selectedNodeId);

if (!node.exists()) {
  console.warn(`Node "${selectedNodeId}" not found`);
  return;
}

const currentFill = node.get("style.fill");
if (currentFill) {
  node.set("style.fill", lightenColor(currentFill));
}
```

### Example 9: Multiple properties in one pass

```typescript
const d2 = D2Code.parse(source);

// Re-read after each set — the shared line array is always up to date
const node = d2.node("apiGateway");
node.set("style.fill", "#1E3A5F");
node.set("style.stroke", "#60A5FA");
node.set("style.stroke-width", "2");
node.set("icon", "https://cdn.example.com/gateway.svg");
node.remove("style.opacity");  // remove a property that shouldn't be there

const updated = d2.toString();
```

---

## Property Reference

All standard D2 node and edge properties work as keys:

### Node properties
| Key | Example value | Quoted? |
|-----|--------------|---------|
| `shape` | `rectangle`, `oval`, `diamond` | No |
| `label` | `My Label` | Yes |
| `icon` | `https://cdn.example.com/icon.svg` | Yes |
| `near` | `top-center` | No |
| `style.fill` | `#1E3A5F` | No |
| `style.stroke` | `#60A5FA` | No |
| `style.stroke-width` | `2` | No |
| `style.stroke-dash` | `3` | No |
| `style.font-color` | `#F1F5F9` | No |
| `style.font-size` | `16` | No |
| `style.opacity` | `0.8` | No |
| `style.border-radius` | `8` | No |
| `style.shadow` | `true` | No |
| `style.bold` | `true` | No |
| `style.3d` | `true` | No |

### Edge properties
| Key | Example value | Quoted? |
|-----|--------------|---------|
| `label` | `uses` | Yes |
| `style.stroke` | `#64748B` | No |
| `style.stroke-width` | `1` | No |
| `style.stroke-dash` | `3` | No |
| `style.animated` | `true` | No |

---

## File Locations

```
src/lib/d2-document/
  index.ts          — import { D2Code } from '@/lib/d2-document'
  types.ts          — LineRange, D2SelectorInterface, D2CodeInterface
  d2-code.ts        — D2Code class
  d2-selector.ts    — D2Selector class
  line-scanner.ts   — node/edge ID → line range
  property-ops.ts   — line-level read/write/remove primitives

src/lib/d2-theme-applicator.ts
                    — reapplyColorTheme(), hasThemeColors()
```
