# Color Theme Feature — Implementation Plan

> 5 palettes · Light & Dark modes · LLM inline generation · Streaming-safe

---

## Strategy: Why LLM Inline (Not Post-Processing)

The LLM already reasons about colors semantically — it decides a node is "primary" or "success" based on context. We are not changing that reasoning; we are only swapping **which hex values** correspond to each semantic role.

**Why NOT post-processing:**
- Applying colors after streaming causes a visible re-render flash (diagram renders once without colors, then again with colors).
- Post-processing would require parsing the D2 AST to know which nodes were assigned which semantic role — fragile and complex.
- The LLM approach is just as accurate, since the semantic reasoning is unchanged.

**The key restructuring:** Replace the scattered color guidance in `D2_LANGUAGE_INSTRUCTIONS` with a short, structured **"Active Color Palette"** section at the top of the instructions. This section is a semantic role → hex value lookup table, injected per-request based on the user's selected theme and current dark/light mode. The bulk of the instructions (shapes, syntax, layout) are completely unchanged.

---

## Architecture

```
ColorThemePicker UI
      │
      │ colorTheme + colorMode
      ▼
useChatInterface (transport body)
      │
      ▼
/api/chat route
      │
      ▼
ChatRequestProcessor
      │  resolves palette from color-themes.ts
      ▼
getD2LanguageInstructions(palette)
      │  injects Active Color Palette section
      ▼
LLM (streaming)
      │
      ▼
D2 code with theme-correct colors
```

---

## Phase 1 — Config Foundation

**Goal:** Extract all color logic into a proper config. Zero behavior change — defaults to Slate Blue. No UI changes.

### New File: `src/config/color-themes.ts`

- Define a `ColorThemePalette` interface with 14 semantic tokens:
  `primaryFill`, `primaryStroke`, `secondaryFill`, `secondaryStroke`,
  `successFill`, `successStroke`, `warningFill`, `warningStroke`,
  `errorFill`, `errorStroke`, `canvasBg`, `edgeColor`, `borderSubtle`, `textPrimary`
- Define a `ColorTheme` type: `{ id, name, description, light: ColorThemePalette, dark: ColorThemePalette }`
- Export all 5 palettes from `ColorPaletteGuide.md` as typed constants:
  - `SLATE_BLUE_THEME` (id: `'slate-blue'`)
  - `INDIGO_VIOLET_THEME` (id: `'indigo-violet'`)
  - `NEUTRAL_PRO_THEME` (id: `'neutral-pro'`)
  - `OCEAN_TEAL_THEME` (id: `'ocean-teal'`)
  - `MIDNIGHT_CODE_THEME` (id: `'midnight-code'`)
- Export `ALL_THEMES: ColorTheme[]` and `DEFAULT_THEME = SLATE_BLUE_THEME`
- Export `getThemeById(id: string): ColorTheme` helper

### Modify: `src/config/d2-language-instructions.ts`

- Convert from `export const D2_LANGUAGE_INSTRUCTIONS = \`...\`` to:
  ```ts
  export function getD2LanguageInstructions(palette: ColorThemePalette): string
  ```
- At the top of the returned string, inject a concise **Active Color Palette** section:
  ```
  ## Active Color Palette
  Use ONLY these color values. Do not use any other hex color values.

  | Role           | Fill          | Stroke        |
  |----------------|---------------|---------------|
  | Primary Node   | ${palette.primaryFill}  | ${palette.primaryStroke}  |
  | Secondary Node | ${palette.secondaryFill} | ${palette.secondaryStroke} |
  | Success Node   | ${palette.successFill}  | ${palette.successStroke}  |
  | Warning Node   | ${palette.warningFill}  | ${palette.warningStroke}  |
  | Error Node     | ${palette.errorFill}    | ${palette.errorStroke}    |
  | Canvas BG      | ${palette.canvasBg}     | —             |
  | Edge / Arrow   | ${palette.edgeColor}    | —             |
  | Border Subtle  | ${palette.borderSubtle} | —             |
  | Text Primary   | ${palette.textPrimary}  | —             |
  ```
- Replace all hardcoded hex values in the instruction body text with the corresponding `palette.*` fields
- Keep a backward-compatible export for any code that still imports the static constant:
  ```ts
  export const D2_LANGUAGE_INSTRUCTIONS = getD2LanguageInstructions(DEFAULT_THEME.light)
  ```

### Modify: `src/lib/server/chat-request-processor.ts`

- Add optional fields to `ChatRequest` interface:
  ```ts
  colorTheme?: string;       // e.g. 'slate-blue'
  colorMode?: 'light' | 'dark';
  ```
- In `generateSystemMessages`, resolve the palette:
  ```ts
  const theme = getThemeById(colorTheme ?? 'slate-blue');
  const palette = theme[colorMode ?? 'light'];
  const instructions = getD2LanguageInstructions(palette);
  ```
- Use `instructions` instead of the static `D2_LANGUAGE_INSTRUCTIONS` import

**Deliverable:** Diagrams now use Slate Blue palette by default (same visual result as before, just sourced from the config).

---

## Phase 2 — API Propagation

**Goal:** The theme the user will eventually select actually travels from client → API → LLM.

### Modify: `src/app/api/chat/route.ts`

- Add `colorTheme` and `colorMode` to the destructured request body:
  ```ts
  const { messages, diagramId, d2Code, workspaceId, colorTheme, colorMode } = await req.json();
  ```
- Forward them to `processChatRequest`

### Modify: `src/lib/server/chat-service.ts`

- No structural changes needed; `ChatRequest` interface update in Phase 1 covers this

### Modify: `src/hooks/useChatInterface.ts`

- Add to `UseChatInterfaceProps`:
  ```ts
  colorTheme: string;
  colorMode: 'light' | 'dark';
  ```
- Use refs to avoid stale closures (mirror the existing `iconsEnabledRef` pattern):
  ```ts
  const colorThemeRef = useRef(colorTheme);
  const colorModeRef = useRef(colorMode);
  useEffect(() => { colorThemeRef.current = colorTheme; }, [colorTheme]);
  useEffect(() => { colorModeRef.current = colorMode; }, [colorMode]);
  ```
- Include in `DefaultChatTransport` body:
  ```ts
  body: () => ({
    diagramId: ...,
    d2Code: ...,
    workspaceId: ...,
    colorTheme: colorThemeRef.current,
    colorMode: colorModeRef.current,
  })
  ```

### Modify: `src/app/api/v1/diagrams/generate/route.ts` + `src/lib/server/diagram-generation-service.ts`

- Add optional `colorTheme?: string` and `colorMode?: 'light' | 'dark'` to `GenerateDiagramRequest`
- Pass into `ChatRequestProcessor.processRequest` so the public API also benefits

**Deliverable:** Theme is wired end-to-end. Changing `colorTheme`/`colorMode` at the hook level now produces differently-colored diagrams.

---

## Phase 3 — Theme Picker UI

**Goal:** Users can choose their color theme from the chat interface. It persists to localStorage and auto-responds to dark/light mode.

### New Constant: `src/lib/constants/icons.ts` (or a new `theme.ts`)

```ts
export const COLOR_THEME_STORAGE_KEY = 'color-theme-preference';
```

### New File: `src/components/chat/ColorThemePicker.tsx`

- shadcn `Select` dropdown (consistent with app's shadcn usage)
- Each option shows:
  - Theme name (e.g. "Slate Blue")
  - A row of 5 colored dots representing primary, secondary, success, warning, error fills
  - The dots switch between light/dark variant based on current `colorMode`
- Props: `value: string`, `onChange: (id: string) => void`, `colorMode: 'light' | 'dark'`

### Modify: `src/components/chat/ModernChatInput.tsx`

- Add `colorTheme`, `onColorThemeChange` props
- Add `ColorThemePicker` to the bottom controls bar (left side, after the Icons button)
- Guard with a feature flag check (same pattern as `showIconsButton`)

### Modify: `src/components/chat/ChatInterface.tsx`

- Add `colorTheme`, `onColorThemeChange` to `ChatInterfaceProps`
- Pass through to `ModernChatInput`

### Modify: `src/components/DiagramChatPage.tsx`

- Add `selectedColorTheme` state (default: `'slate-blue'`):
  ```ts
  const [selectedColorTheme, setSelectedColorTheme] = useState('slate-blue');
  ```
- Hydrate from localStorage on mount (same pattern as `iconsEnabled`):
  ```ts
  useEffect(() => {
    const stored = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (stored) setSelectedColorTheme(stored);
  }, []);
  ```
- Persist on change:
  ```ts
  useEffect(() => {
    localStorage.setItem(COLOR_THEME_STORAGE_KEY, selectedColorTheme);
  }, [selectedColorTheme]);
  ```
- Derive `colorMode` from `next-themes`:
  ```ts
  const { resolvedTheme } = useTheme();
  const colorMode = resolvedTheme === 'dark' ? 'dark' : 'light';
  ```
- Pass `selectedColorTheme`, `colorMode`, `setSelectedColorTheme` into `useChatInterface` and through to `ChatInterface`

**Deliverable:** Full working feature. Users pick a theme, it persists, and all generated diagrams use that theme's palette for their current light/dark mode.

---

## Phase 4 — Re-theme Existing Diagrams (Future)

**Goal:** Allow users to apply a different color theme to a diagram that was already generated.

- A "Re-apply theme" button in the diagram canvas header or toolbar
- Builds a color substitution map: `oldPalette.primaryFill → newPalette.primaryFill`, etc.
- Runs a search-and-replace on the current D2 code string
- Re-compiles and re-renders
- Saves the new D2 code

**Also future:**
- Save `colorTheme` alongside the diagram in the database so it's remembered when a diagram is reopened

---

## Files Changed Summary

| Phase | File | Change |
|-------|------|--------|
| 1 | `src/config/color-themes.ts` | **New** — all 5 palettes |
| 1 | `src/config/d2-language-instructions.ts` | Static export → parameterized function |
| 1 | `src/lib/server/chat-request-processor.ts` | Accept + resolve theme params |
| 2 | `src/app/api/chat/route.ts` | Accept `colorTheme`, `colorMode` from body |
| 2 | `src/hooks/useChatInterface.ts` | Add theme props + refs + transport body |
| 2 | `src/app/api/v1/diagrams/generate/route.ts` | Accept optional theme params |
| 2 | `src/lib/server/diagram-generation-service.ts` | Forward theme to processor |
| 3 | `src/components/chat/ColorThemePicker.tsx` | **New** — theme selector component |
| 3 | `src/components/chat/ModernChatInput.tsx` | Add picker to controls bar |
| 3 | `src/components/chat/ChatInterface.tsx` | Add theme props |
| 3 | `src/components/DiagramChatPage.tsx` | State + localStorage + `useTheme` |

---

## Notes

- **LLM prompt caching**: The `Active Color Palette` section changes per theme, which will bust Anthropic prompt cache if caching is ever re-enabled. Since `isCachingEnabled()` defaults to `false`, this is not a concern for now. When caching is re-enabled, the palette section should be appended as the last (non-cached) system message.
- **Class diagrams**: The existing rule "class shapes must NEVER have color styling" is preserved — the palette section only covers non-class nodes.
- **SQL tables**: The existing rule "sql_table uses `#0A0F25` fill" should be updated in Phase 1 to use `palette.canvasBg` or a dedicated dark token.
