# Implementation Notes: Consolidate Synthetic-Node Save Logic

## Context

`D2WidgetPanel.tsx` contains inline save logic inside `handleSave()` (lines 72–140) that:
1. Patches the element for sequence diagrams (ensures `shape: rectangle`)
2. Handles synthetic-node insertion (builds a full code block with label, shape, and style)
3. Calls `generateUpdatedD2Code()` for non-synthetic saves
4. Re-reads the element with `parseD2Element()` after saving (to refresh widget state)

`src/components/editor/utils/d2ElementHandlers.ts` already has a `handleSaveElement()` function that is supposed to own the save concern, but it:
- Is never imported anywhere (dead utility)
- Has an outdated synthetic path: inserts only a single-line `name: "label"` declaration, missing shape, style, and markdown support

**Goal:** Upgrade `handleSaveElement()` to be the canonical, complete save function, then simplify `D2WidgetPanel.tsx` to delegate to it. The post-save UI re-parse stays in the panel because it is UI state management, not save logic.

---

## File 1: `src/components/editor/utils/d2ElementHandlers.ts`

**Full replacement** of the file:

```typescript
import { generateUpdatedD2Code, generateMarkdownCode } from '@/lib/d2-parser/generator';
import { formatD2StyleValue } from '@/lib/d2-parser/generator/formatting';
import type { D2Element, D2Node, D2MarkdownBlock } from '@/lib/d2-parser/types';
import type { BlockInfo } from '../hooks/useD2ElementParser';

/**
 * Computes the updated D2 source string after a widget panel save.
 * Returns the new code string; the caller is responsible for calling onCodeUpdate.
 */
export function handleSaveElement(
    d2Code: string,
    modifiedElement: D2Element,
    blockInfo: BlockInfo,
    diagramType?: string
): string {
    // Patch sequence diagram nodes to always have shape: rectangle
    let elementToSave = modifiedElement;
    if (diagramType === 'sequence' && modifiedElement.type === 'node') {
        const node = { ...(modifiedElement.data as D2Node) };
        if (!node.shape) node.shape = 'rectangle';
        elementToSave = { ...modifiedElement, data: node };
    }

    // Synthetic node: the element doesn't exist in source yet — insert a new block
    if (blockInfo.synthetic && blockInfo.insertAtLine !== undefined) {
        const insertIdx = Math.max(0, blockInfo.insertAtLine);
        const lines = d2Code.split(/\r?\n/);

        if (elementToSave.type === 'markdown') {
            const md = elementToSave.data as D2MarkdownBlock;
            const mdCode = generateMarkdownCode(md);
            return [...lines.slice(0, insertIdx), mdCode, ...lines.slice(insertIdx)].join('\n');
        }

        // Node / default: build a full block
        const name = elementToSave.id;
        let label = name;
        let shape = '';
        let style: Record<string, unknown> = {};
        if (elementToSave.type === 'node') {
            const node = elementToSave.data as D2Node;
            label = node.label || name;
            shape = node.shape || '';
            style = (node.style as Record<string, unknown>) || {};
        }

        const blockLines = [`${name}: {`];
        if (label && label !== name) blockLines.push(`  label: "${label}"`);
        if (shape) blockLines.push(`  shape: ${shape}`);
        Object.entries(style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                blockLines.push(`  style.${key}: ${formatD2StyleValue(value as string | number)}`);
            }
        });
        blockLines.push('}');

        return [...lines.slice(0, insertIdx), ...blockLines, ...lines.slice(insertIdx)].join('\n');
    }

    // Normal save: regenerate the element's block in-place
    return generateUpdatedD2Code(d2Code, elementToSave, blockInfo.startLine, blockInfo.endLine);
}
```

Key changes from the old version:
- Signature: removed `onCodeUpdate` callback, added `diagramType?: string`, **returns `string`**
- Absorbed the sequence shape patch (was inline in `D2WidgetPanel`)
- Upgraded synthetic path: handles markdown, builds a full styled block (was a single-line insert)
- Uses `formatD2StyleValue` from the generator (consistent with `element-generators.ts`) instead of the raw `typeof value === 'string' ? '"' + value + '"' : value` inline hack

---

## File 2: `src/components/editor/D2WidgetPanel.tsx`

**Replace `handleSave` (lines 72–140)** with the slimmed-down version below.

Also update the imports at the top of the file:

Remove from imports:
```typescript
import { generateUpdatedD2Code, generateMarkdownCode } from '@/lib/d2-parser/generator';
```

Add to imports:
```typescript
import { handleSaveElement } from './utils/d2ElementHandlers';
```

(`parseD2Element` import stays — it is still used for the post-save re-read.)

Replace `handleSave`:

```typescript
const handleSave = () => {
    if (!modifiedElement || !blockInfo) return;

    const updatedCode = handleSaveElement(d2Code, modifiedElement, blockInfo, diagramType);
    onCodeUpdate(updatedCode);
    setHasChanges(false);

    // Re-read the element after save to keep widget state in sync
    try {
        const parsed = parseD2Element(
            updatedCode,
            blockInfo.startLine,
            blockInfo.endLine,
            selectedDiagramId || '',
            diagramType
        );
        if (parsed) {
            setModifiedElement(JSON.parse(JSON.stringify(parsed)));
        }
    } catch {
        // ignore re-parse errors; the save already succeeded
    }

    if (blockInfo.synthetic) {
        onClose();
    }
};
```

---

## What Does NOT Change

- `useD2ElementParser.ts` — untouched
- All editor components (`NodeEditor`, `EdgeEditor`, etc.) — untouched
- `generateUpdatedD2Code`, `generateMarkdownCode` — untouched
- The post-save `parseD2Element` call stays in `D2WidgetPanel.tsx` (it is UI state, not save logic)
- `handleSaveForFontSize` in `D2WidgetPanel.tsx` — untouched (font size has its own path)

---

## Verification Checklist

After implementing, verify these scenarios still work:

1. **Normal node edit** (change fill color on a flowchart node) — triggers the `generateUpdatedD2Code` path
2. **Synthetic sequence node** (click an actor in a sequence diagram that has no explicit declaration) — triggers the block-insertion path; panel closes after save
3. **Synthetic markdown** (if applicable) — triggers `generateMarkdownCode` path
4. **Sequence diagram node edit** (existing declared node) — shape is patched to `rectangle` before save
5. **No regressions** in `D2WidgetPanel.tsx` — the `D2MarkdownBlock` import can be removed if it is no longer used in the file after the refactor; check and clean up unused imports
