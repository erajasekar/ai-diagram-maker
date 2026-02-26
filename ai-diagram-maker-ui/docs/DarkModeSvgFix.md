# Dark Mode SVG Fix

## Summary

Fixed dark mode rendering in d2-generated SVGs by using d2's native `darkThemeID` render option.

When the user selects dark mode, `darkThemeID` is set to `D2_DARK_THEME_ID` (default: 200 — d2's built-in dark theme). For light mode, `darkThemeID` is set to `0` (d2 default/no dark override). This causes d2 to produce a self-contained SVG with correct colors for the canvas background, text, connection lines, and arrowheads — in both browser display and SVG/PNG exports.

---

## Solution: `darkThemeID` in Render Options

d2's `render()` call accepts a `darkThemeID` option. When set to a non-zero value, d2 uses that theme as the dark variant, baking the correct colors directly into the SVG's CSS and presentation attributes.

```typescript
// dark mode  → darkThemeID: D2_DARK_THEME_ID (e.g. 200)
// light mode → darkThemeID: 0
const svg = await d2.render(diagram, {
  darkThemeID: colorMode === 'dark' ? D2_DARK_THEME_ID : 0,
});
```

This is d2's designed mechanism and makes every output (browser, SVG export, PNG export) correct without any post-processing.

---

## Configuration

`D2_DARK_THEME_ID` is a server-side environment variable (default: `200`). Set it in `.env` to override the dark theme ID.

For the client-side WASM compiler, the dark theme ID is hardcoded to `200` (d2's standard dark theme). Server-side compilation reads from `config.d2.darkThemeId`.

---

## Data Flow

```
useD2CodeProcessor / diagram-generation-service
  colorMode = colorThemeRef.current.mode  ('light' | 'dark')
        ↓
  compileD2ClientSide(d2Code, ..., colorMode)
  compileD2ServerSide(d2Code, colorMode)
        ↓
  getRenderOptions(colorMode)
  → { darkThemeID: colorMode === 'dark' ? D2_DARK_THEME_ID : 0 }
        ↓
  d2.render(diagram, renderOptions)
        ↓
  SVG with correct dark/light colors baked in
```

---

## Files Changed

- **`src/lib/d2-client-compiler.ts`** — `getRenderOptions(colorMode)` returns `{ darkThemeID }` conditionally; exported `compileD2ClientSide` and `compileD2ClientSideDebounced` accept `colorMode`
- **`src/lib/server/d2-server-compiler.ts`** — same pattern; reads `config.d2.darkThemeId` for the theme ID value
- **`src/app/api/compile-d2/route.ts`** — accepts `colorMode` from request body, passes to `getRenderOptions`
- **`src/hooks/useD2CodeProcessor.ts`** — passes `colorThemeRef.current.mode` to compile functions; removed `palette` from `colorThemeRef` type
- **`src/components/DiagramChatPage.tsx`** — `colorThemeRef` simplified to `{ mode }` only
- **`src/lib/server/diagram-generation-service.ts`** — passes `this.colorMode` to `compileD2ServerSide`; removed `palette` derivation
- **`src/lib/config.ts`** — removed `D2_THEME` / `NEXT_PUBLIC_D2_THEME`; added `D2_DARK_THEME_ID` (default `200`)

---

## Files Removed

- **`src/lib/d2-theme-overrides.ts`** — compile-time `vars: { d2-config: { theme-overrides } }` injection (no longer needed)
- **`src/lib/d2-svg-post-processor.ts`** — post-compilation CSS class rewriting in SVG (no longer needed)

---

## Previous Approaches (Replaced)

### Approach 1: CSS injection in SvgRenderer
Injected a `<style>` block with `!important` CSS overrides into the SVG string. Fixed browser rendering but not SVG/PNG exports.

### Approach 2: compile-time `theme-overrides` + SVG post-processing
Injected a `vars: { d2-config: { theme-overrides } }` block before compilation (for the Node.js/server compiler) and rewrote CSS class declarations in the SVG string after rendering (for the client WASM compiler, which ignored the vars block). This worked but required two separate mechanisms and was tied to a specific color palette.

The `darkThemeID` render option is the clean, single-mechanism solution supported by both the client WASM and server Node.js builds.
