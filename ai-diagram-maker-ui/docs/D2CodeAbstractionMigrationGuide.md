# D2 Code Abstraction — What Changes and What Stays

> How the `D2Code` abstraction layer relates to the existing `d2-parser` codebase.

---

## The Problem Being Solved

Before `D2Code`, every feature that needed to read or write D2 source properties was implemented with ad-hoc regex. The same basic operations (find a node, read its fill color, replace a value) were re-solved in multiple places:

- `icon-replacer.ts` — 282 lines, 4 cascading regex strategies just to set one property
- `d2-font-size-utils.ts` — separate regex for each arrow type and each direction
- `code-generator.ts` — full block regeneration to change a single style value
- `type-parsers.ts` — complex pattern matching to extract properties from blocks

Each of these worked, but they were hard to extend, fragile under edge cases, and impossible to test in isolation.

`D2Code` is **not a rewrite** of D2 manipulation. It is a new, clean layer that sits alongside the existing code and handles the property read/write concern that was previously scattered across regex utilities. Existing features continue working exactly as before.

---

## Architecture: Two Distinct Concerns

The `d2-parser` codebase handles two very different problems that are now cleanly separated:

```
D2 Source Code
      │
      ├── Concern A: Which lines belong to which element?
      │   (Which lines in the file are "myNode"? Which is the clicked edge?)
      │   ── Handled by: d2-parser (stays as-is)
      │
      └── Concern B: Read/write a property within a known line range
          (What is myNode's fill? Set it to #FF0000.)
          ── Handled by: D2Code (new)
```

These two concerns were previously tangled together. `D2Code` cleanly owns Concern B.

---

## What STAYS Unchanged

These files and the logic inside them are **untouched** and continue to work exactly as before.

### Element Discovery (SVG click → line range)

| File | Responsibility |
|------|---------------|
| `src/lib/d2-parser/extractor/block-extraction.ts` | Entry point: `extractHighlightedBlock()` |
| `src/lib/d2-parser/extractor/block-extraction-composite-handlers.ts` | Handles `parent::field`, inner edges, layer nodes |
| `src/lib/d2-parser/extractor/block-extraction-helpers.ts` | SQL table detection, field line finding |
| `src/lib/d2-parser/extractor/line-matching.ts` | `findMatchingLineIndex()` — maps SVG element IDs to source lines |
| `src/lib/d2-parser/extractor/utilities.ts` | String normalization helpers |
| `src/lib/d2-parser/svg-node-mapper.ts` | SVG DOM element → D2 node ID |

This whole pipeline handles the complex SVG-to-source mapping problem: composite IDs (`parent::field`), dotted paths, occurrence indices (`[2]`), inner edges, synthetic sequence nodes, etc. It is well-tested and battle-hardened. `D2Code` does not attempt to replace it.

### Element Parsing (line range → typed object)

| File | Responsibility |
|------|---------------|
| `src/lib/d2-parser/parser/element-parser.ts` | `parseD2Element()` — dispatch to type-specific parsers |
| `src/lib/d2-parser/parser/type-parsers.ts` | `parseNode()`, `parseEdge()`, `parseField()`, `parseMarkdown()` |
| `src/lib/d2-parser/parser/helpers.ts` | `determineElementType()`, `dedent()` |
| `src/lib/d2-parser/parser/arrow-detection-utils.ts` | Edge/field pattern detection |
| `src/lib/d2-parser/types.ts` | `D2Node`, `D2Connection`, `D2Field`, `D2MarkdownBlock` interfaces |

This pipeline converts raw D2 text into typed TypeScript objects. It powers the widget panel UI which reads `node.style.fill`, `edge.connectionType`, etc. to populate form fields. This stays unchanged.

### Code Generation (typed object → D2 text)

| File | Responsibility |
|------|---------------|
| `src/lib/d2-parser/generator/code-generator.ts` | `generateUpdatedD2Code()` — splice regenerated element back |
| `src/lib/d2-parser/generator/element-generators.ts` | `generateNodeCode()`, `generateEdgeCode()`, etc. |
| `src/lib/d2-parser/generator/formatting.ts` | `formatD2StyleValue()` |

When a user edits a node's shape or label in the widget panel, the full save flow (parse → UI edit → regenerate → splice) still goes through this pipeline. It is **not deprecated** — it handles complex cases like preserving untyped nested blocks, markdown content, and field orderings that are out of scope for `D2Code`'s surgical property editing.

### Diagram Type Detection

| File | Responsibility |
|------|---------------|
| `src/lib/d2-parser/diagram-type-detector.ts` | `getDiagramType()`, `isERDiagram()`, `isSequenceDiagram()`, etc. |
| `src/lib/d2-parser/constants/diagram-edit-info.ts` | `DiagramType` union type |

### Widget Panel Hook

| File | Responsibility |
|------|---------------|
| `src/components/editor/hooks/useD2ElementParser.ts` | Bridges SVG selection → `{ element, blockInfo }` |

The `blockInfo.startLine / blockInfo.endLine` it provides is actually the **bridge point** where `D2Code` can be used via `d2.at(startLine, endLine)`.

### Font Size Utilities

`src/lib/d2-font-size-utils.ts` — unchanged. The font size feature uses D2 glob selectors (`**: { style.font-size: 20 }`) which are document-level rules, not node-specific properties. These are still appended/removed as text blocks.

### All Editor UI Components

`src/components/editor/editors/` — all unchanged. The editors continue to work with the `D2Element` / `D2Node` / `D2Connection` typed objects they always have.

---

## What CHANGED

### 1. New: `src/lib/d2-document/` — The D2Code Abstraction

Five new files, zero existing files modified:

```
src/lib/d2-document/
  types.ts          — LineRange, D2SelectorInterface, D2CodeInterface
  property-ops.ts   — line-level get/set/remove/replaceAll (pure functions)
  line-scanner.ts   — findNodeRange(), findEdgeRange() (ID → line range)
  d2-selector.ts    — D2Selector class: get/set/remove on a line range
  d2-code.ts        — D2Code class: parse/node/edge/at/replaceValues/toString
  index.ts          — public exports
```

`D2Code` owns **Concern B only**: given that you know (or can find) where an element lives in the source, read or modify its properties cleanly.

### 2. New: `src/lib/d2-theme-applicator.ts` — Phase 4 Color Re-theming

Built on `D2Code.replaceValues()`. Takes current D2 code and a target `ColorThemePalette`, builds a full replacement map from all known palettes to the target, and replaces only style-property values (not URLs, labels, or comments).

### 3. Refactored: `src/lib/d2-parser/icon-replacer.ts`

**Function signatures unchanged** — callers (`useIconPicker.ts`) needed zero modification.

| Before | After |
|--------|-------|
| 282 lines | ~130 lines |
| 4 cascading regex strategies per function | `D2Code.parse() → .node(id).set/get/remove("icon")` |
| Separate inline-block, multi-line-block, simple-line, no-block paths | Handled uniformly by `property-ops.ts` `setProperty()` |
| Duplicate ID-cleaning logic in all 3 functions | Extracted to `cleanNodeId()` helper |

The special behavior of changing `shape: image` → `shape: rectangle` on icon removal is preserved, now implemented as a clean `.get("shape")` check followed by `.set("shape", "rectangle")`.

### 4. New UI: Re-apply Theme Button in Canvas Header

| File | Change |
|------|--------|
| `src/components/canvas/types.ts` | Added optional `onReapplyTheme?: () => void` to `DiagramCanvasHeaderProps` |
| `src/components/canvas/DiagramCanvas.tsx` | Added Palette icon button (visible in Edit/Code mode only) |
| `src/components/DiagramChatPage.tsx` | Added `handleReapplyTheme` callback using `reapplyColorTheme()` |

---

## Migration Path for Remaining Features

The following are **candidates for future migration** to `D2Code`. They are not urgent — everything still works — but migrating them would reduce complexity.

### Widget Panel Save Flow

**Current:** `parseD2Element()` → UI edit → `generateUpdatedD2Code()` → splice

**With D2Code:** For simple property changes (color, stroke-width), the save could use `d2.at(startLine, endLine).set("style.fill", value)` instead of full regeneration. The `blockInfo` from `useD2ElementParser` is the bridge.

The full regeneration path stays relevant for structural changes (shape type, fields, markdown content, label changes) where the generator produces the whole block from scratch.

### Font Size Utilities

`d2-font-size-utils.ts` uses document-level D2 glob selectors that are text blocks, not node properties. These don't map to `D2Code` node/edge selectors directly, so migration here is lower value.

### Type Parsers (read direction)

`type-parsers.ts` does property extraction (reading `style.fill` etc.) as part of building typed objects. `D2Code` now handles the same reading via `selector.get()`. These can coexist — the typed-object approach is still useful for the widget panel UI that needs a fully structured `D2Node` object.

---

## Decision Framework: When to Use Which

| Scenario | Use |
|----------|-----|
| SVG click → find which element was clicked | `d2-parser/extractor/` |
| Need a typed `D2Node` / `D2Connection` object for the UI | `d2-parser/parser/` + `generator/` |
| Read or write one or a few properties on a known element | `D2Code` |
| New standalone feature that modifies source properties | `D2Code` |
| Color theme replacement across entire document | `D2Code.replaceValues()` |
| Icon set/get/remove | `D2Code` (already migrated) |
| Font size glob rules (document-level wildcards) | Keep as-is in `d2-font-size-utils.ts` |
