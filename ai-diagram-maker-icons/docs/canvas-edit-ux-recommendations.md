# Canvas Edit UX: Options and Recommendations

This document captures UX options for adding editing features to the AI Diagram Maker canvas: moving from a right-side panel to context-specific controls, and deciding where popups (e.g., icon picker) should appear.

---

## Context

- **Original approach**: Right-side "Edit Node" panel with many fields (label, shape, fill, stroke, nested elements). It shows too much at once instead of context-specific controls.
- **Current experiment**: Bottom edit bar that shows context-specific controls based on what the user clicked (e.g., icon → "Change icon" / "Delete icon"). Font size lives in the top nav bar.
- **Open question**: When the user clicks "Change icon" (or similar), should the popup appear **next to the element** or **above the edit bar**?
- **Future goal**: Remove the right-side edit panel and provide all context-specific edit options in the canvas area.

---

## Option A: Bottom Context Bar + Anchored Popups (Recommended)

### How it works

- When the user clicks any element (node, edge, icon, markdown), a **bottom bar** appears with only the controls relevant to that element type.
- Clicking a control that needs more input (e.g., "Change icon", "Fill color") opens a **popup anchored above the bottom bar**, not next to the element.
- The bar disappears when the user clicks on empty canvas.

### Why this fits the app

1. **Predictable location** — Users always know where to look. The current "Change icon" / "Delete icon" bar at the bottom already feels natural.
2. **No diagram occlusion** — Popups near elements would cover neighboring nodes in dense D2 diagrams (e.g., AWS architecture). Anchoring above the bar keeps the diagram visible.
3. **Scales to element types** — Nodes, edges, icons, layers, markdown, class diagrams, ERD tables can each get a tailored control set in the same bar.
4. **Mobile-friendly** — A fixed bottom bar is easier to tap than floating toolbars.
5. **Clean migration** — The current side panel content can be refactored into bar-sized segments; "full editor" can become a "More options" popup from the bar.

### Element-specific bar layouts

- **Node**: `[Label] [Shape] [Fill Color] [Stroke Color] [More...]`
- **Icon node**: `[Change Icon] [Delete Icon] [Fill Color] [Stroke Color]`
- **Edge**: `[Label] [Style] [Color] [More...]`
- **Layer node**: `[Label] [Fill Color] [Nested Elements >]`
- **Markdown**: `[Edit Content]`

### Popup placement

Popups (icon picker, color picker, etc.) are **anchored above the bottom bar**, centered on the button that opened them. This matches the current icon picker behavior and avoids covering the diagram.

---

## Option B: Floating Toolbar Near Element (Figma-style)

### How it works

- A small toolbar appears next to the selected element (above or below).
- Popups extend from this floating toolbar.

### Pros

- Zero eye travel; controls appear where the user is looking.
- Feels like direct manipulation.

### Cons for this app

- **Occlusion** — In dense D2 diagrams (e.g., EC2 inside VPC inside AWS Cloud), a toolbar near one node overlaps neighbors and labels.
- **Positioning complexity** — Logic needed for flip above/below, left/right, zoom, and canvas edges.
- **Zoom sensitivity** — Toolbar size vs. element size changes awkwardly at different zoom levels.
- **Mobile** — Small, moving targets are harder to tap.

### Verdict

Good for simple whiteboard tools; problematic for structured, dense diagrams like ours.

---

## Option C: Hybrid (Floating Quick Actions + Bottom Detail Bar)

### How it works

- A small floating "pill" appears near the element with 2–3 quick actions (e.g., color dot, delete).
- "..." on the pill opens the bottom bar with full controls.
- Popups anchor to the bottom bar.

### Pros

- Quick single-action edits (e.g., color) happen near focus.
- Complex edits stay in a stable location.

### Cons for this app

- **Two systems** — Floating pills and bottom bar mean more code and edge cases.
- **Inconsistent model** — Users must learn "some controls float, some are at the bottom."
- **Pill still occludes** — Even a small pill can cover labels or nearby nodes.
- **Diminishing returns** — Little time saved vs. one click on a bottom bar.

### Verdict

Over-engineered for current needs. Revisit only if testing shows the bottom bar causes too much eye travel.

---

## Recommendation: Option A

Use a **bottom context bar** with **popups anchored above the bar**.

### Layout sketch

```
+----------------------------------------------------------+
|  Diagram Canvas Header (View/Edit toggle, Font, Export)   |
+----------------------------------------------------------+
|                                                          |
|                   Diagram Canvas                         |
|               (click elements here)                       |
|                                                          |
|  +---------------------------------------------------+   |
|  |  [Icon Picker / Color Picker popup above bar]      |   |
|  +---------------------------------------------------+   |
|  | Context Bar: [Change Icon] [Delete] [Color] [More] |   |
|  +---------------------------------------------------+   |
|                                            [Zoom Ctrls]  |
+----------------------------------------------------------+
```

### Key design decisions

1. **Popup placement**: Above the bottom bar, horizontally centered on the trigger button. Never floating next to the element.
2. **No "Save Changes"**: Apply changes immediately when the user picks an icon, color, shape, etc. For text (e.g., label), apply on blur or Enter.
3. **"More options"**: A "More..." button on the bar opens a compact popup (not a full side panel) for advanced options (e.g., stroke width). This replaces the side panel.
4. **Zoom controls**: Remain in the bottom-right of the canvas; do not conflict with the context bar.
5. **Deselection**: Clicking empty canvas dismisses the context bar and any open popup.

---

## Implementation Plan: Canvas Context Edit Bar

### Architecture

- Replace the 320px right-side `D2WidgetPanel` with a fixed bottom context bar inside the canvas area.
- The bar shows different controls by element type. Complex inputs (icon picker, color picker) open as popups above the bar.

### Component structure

- **CanvasContextBar** — New component in `ai-diagram-maker-ui/src/components/canvas/`. Receives selected element type and data; renders the right control set.
- **Reuse** — Existing editors from `ai-diagram-maker-ui/src/components/editor/editors/` adapted to a horizontal inline layout.
- **IconPickerModal** — Keep as a popup above the bar (from `ai-diagram-maker-ui/src/components/diagram/icon-picker/IconPickerModal.tsx`).
- **ColorPicker** — Use as a popup above the bar (from `ai-diagram-maker-ui/src/components/ui/ColorPicker.tsx`).

### Files to create or modify

| Action   | Path |
|----------|------|
| Create   | `ai-diagram-maker-ui/src/components/canvas/CanvasContextBar.tsx` |
| Create   | `ai-diagram-maker-ui/src/components/canvas/context-bar/NodeControls.tsx` |
| Create   | `ai-diagram-maker-ui/src/components/canvas/context-bar/EdgeControls.tsx` |
| Create   | `ai-diagram-maker-ui/src/components/canvas/context-bar/IconControls.tsx` |
| Modify   | `ai-diagram-maker-ui/src/components/DiagramChatPage.tsx` — use CanvasContextBar instead of side panel + icon bar |
| Modify   | `ai-diagram-maker-ui/src/components/canvas/DiagramCanvas.tsx` — layout for bottom bar |

### Migration from side panel

1. **Phase 1**: Implement the bottom context bar alongside the existing side panel (optional feature flag or toggle).
2. **Phase 2**: After validation, remove side panel code: `D2WidgetPanel`, `D2WidgetPanelContent`, `D2WidgetPanelHeader`, `D2WidgetPanelFooter`.
3. The current bottom icon bar in `DiagramChatPage.tsx` (lines ~892–926) is folded into the new `CanvasContextBar`.

### Implementation todos

1. Create `CanvasContextBar` with element-type detection and horizontal layout.
2. Build `NodeControls` with inline label, shape dropdown, color pickers opening as popups above the bar.
3. Build `IconControls` (migrate existing bottom icon buttons and anchor `IconPickerModal` above the bar).
4. Build `EdgeControls` with inline label, line style, color.
5. Build compact "More options" popup for advanced properties (e.g., stroke width).
6. Integrate `CanvasContextBar` into `DiagramChatPage` and remove old panel + icon bar usage.
7. Wire immediate-apply behavior (no Save button) for all control types.
8. Remove `D2WidgetPanel` and related panel components once the context bar is validated.

---

## Summary

- **Use Option A**: Bottom context bar + popups above the bar.
- **Do not** place popups next to the clicked element; they would obscure dense diagrams.
- **Do** keep font size in the top nav as a global control.
- **Do** apply changes immediately and use "More..." for advanced options instead of a full side panel.
