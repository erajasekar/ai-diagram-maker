# Dark Mode SVG Fix

## Summary

Fixed three dark mode rendering issues in d2-generated SVGs:
1. **Canvas background was white** — d2's background `<rect>` hardcodes `fill="#FFFFFF"` (N7 color)
2. **Title text invisible** — d2 defaults to near-black N1 color (`#0A0F25`) for title/text
3. **Connection lines/arrows invisible** — d2 defaults to dark navy B1 color (`#000E3D`) for edges

The fix also addressed that **SVG and PNG exports** were broken (the earlier CSS-injection approach only worked in the browser; exports use the raw SVG). The solution switched to d2's native `theme-overrides` mechanism which bakes correct colors directly into the SVG at compile time.

---

## Root Cause

d2 uses a palette of "neutral" color variables (N1, N2, N7, B1, etc.) for structural SVG elements. When we prompt the LLM to generate dark-themed shapes, it adds explicit `style.fill`/`style.stroke` hex colors to those shapes. However, the background rect, title text, and connection lines all inherit d2's default neutral palette — which is designed for a white background.

---

## Solution: d2 `theme-overrides` at Compile Time

d2 supports a `vars: { d2-config: { theme-overrides: { ... } } }` block in d2 code that overrides specific palette colors. When injected before compilation, d2 bakes the overridden values into both the CSS and the SVG presentation attributes, making every output (browser, SVG export, PNG export) correct.

The injection is **compile-time only** — the d2 code stored in the database is never modified.

Colors overridden in dark mode:
- `N7` → `palette.canvasBg` (background rect)
- `N1` → `palette.textPrimary` (title text, other neutral text)
- `N2` → `palette.edgeColor` (edge labels)
- `B1` → `palette.edgeColor` (connection lines and arrowheads)

---

## Files Changed

### New File

**`src/lib/d2-theme-overrides.ts`**
- `injectThemeOverrides(d2Code, palette, colorMode)` — prepends the vars block when `colorMode === 'dark'`; skips if the d2 code already contains `d2-config:` to avoid conflicts; no-op in light mode

### Modified Files

**`src/hooks/useD2CodeProcessor.ts`**
- Added `colorThemeRef?: React.RefObject<{ mode, palette } | null>` to `UseD2CodeProcessorProps`
- `compileD2Code` reads `colorThemeRef.current` and calls `injectThemeOverrides()` before every `compileD2ClientSide()` call
- `renderD2WithTerrastruct` does the same before `compileD2ClientSideDebounced()` (covers streaming preview)
- Using a ref (not state) means it never appears in `useCallback` dependency arrays

**`src/components/DiagramChatPage.tsx`**
- `colorThemePalette` is now derived directly from `getThemeById(selectedColorTheme)[colorMode]` (replacing the separate `canvasBg` derivation)
- `colorThemeRef` is created and updated synchronously on every render: `colorThemeRef.current = { mode: colorMode, palette: colorThemePalette }`
- `colorThemeRef` is passed to `useD2CodeProcessor`
- Added `useEffect` that recompiles the current diagram when `colorMode` or `selectedColorTheme` changes, so the SVG displayed always reflects the active theme
- Removed the `colorMode`/`colorThemePalette` props previously passed to `<DiagramCanvas>` and `<FullscreenDiagramViewer>` (no longer needed)

**`src/lib/server/d2-server-compiler.ts`**
- `ServerD2Compiler.compile()` now accepts optional `colorMode` and `palette` params
- Calls `injectThemeOverrides()` before `d2.compile()` when those are provided
- `compileD2ServerSide()` exported function updated with the same optional params

**`src/lib/server/diagram-generation-service.ts`**
- `compileD2ToSvg()` derives the palette via `getThemeById(this.colorTheme)[this.colorMode]` and passes it to `compileD2ServerSide()`

**`src/components/canvas/SvgRenderer.tsx`**
- Removed the CSS injection block (the `!important` style overrides for `.fill-N7`, `.fill-N1`, `.stroke-B1`, etc.)
- Removed `colorMode` and `colorThemePalette` from the destructured props

**`src/components/canvas/types.ts`**
- Removed `colorMode?: 'light' | 'dark'` and `colorThemePalette?: ColorThemePalette` from `SvgRendererProps`
- Removed the same two props from `DiagramCanvasProps`
- Removed the `import type { ColorThemePalette }` import

**`src/components/canvas/DiagramCanvas.tsx`**
- Removed `colorMode` and `colorThemePalette` from the destructured props and from the `<SvgRenderer>` JSX

**`src/components/canvas/FullscreenDiagramViewer.tsx`**
- Removed `colorMode` and `colorThemePalette` from the props interface, destructuring, and `<SvgRenderer>` JSX
- Removed the `import type { ColorThemePalette }` import

**`src/config/d2-language-instructions.ts`**
- Added `style.font-color: "${palette.textPrimary}"` to both title block examples (lines ~351 and ~880) and the notes/annotations block so the LLM always generates font-color on title/annotation elements
- This fixes title text in exports for newly generated diagrams at the source level

---

## Data Flow (After Fix)

```
DiagramChatPage
  colorThemeRef.current = { mode, palette }  ← updated every render
        ↓
  useD2CodeProcessor.compileD2Code(d2Code)
        ↓
  injectThemeOverrides(d2Code, palette, mode)  ← prepends vars block if dark
        ↓
  compileD2ClientSide(codeWithOverrides)
        ↓
  d2 bakes N7/N1/N2/B1 colors into SVG CSS + presentation attributes
        ↓
  compiledSvg  ← correct colors for browser, SVG export, PNG export
```

---

## What Was Tried First (and Why Replaced)

An earlier approach injected a `<style>` block with `!important` CSS overrides into the SVG string inside `SvgRenderer.tsx`. That fixed browser rendering but **not exports**, because:
- SVG export: While the `<style>` block is in the file, some renderers don't apply `!important` CSS overrides over SVG presentation attributes
- PNG export: The canvas-based PNG renderer doesn't reliably honor the injected CSS

The `theme-overrides` approach is d2's designed mechanism for this and modifies the actual values at source, making the SVG self-contained and correct in all rendering contexts.

---

## Known Limitations / Follow-up Items

- The `/api/compile-d2` route (`src/app/api/compile-d2/route.ts`) does not yet accept `colorMode`/`palette` in its request body. This route appears to be a legacy/alternative path not used in the main chat flow. If it becomes relevant, the same `injectThemeOverrides` call can be added there.
- `useRevisionViewer.ts` recompiles d2 code for revision history. It calls `compileD2ClientSide()` directly without theme injection. If revision SVGs need dark mode colors, the same pattern should be applied there.
