# Onboarding Design: Prompt Cards + Coach Marks

**Status:** Implemented in app (this doc may lag code — verify behavior in `DiagramChatPage`, `OnboardingCoachMarks`, `diagram/[id]/page.tsx`).  
**Goal:** Educate first-time users about key features, accelerate their first aha moment, and increase conversion to paid.

---

## Overview

Two-phase onboarding that works independently of each other:

1. **Phase 1 — Prompt Cards** (empty state in `ChatInterface`): Shown when a user has no messages yet. Replaced by the conversation once the first message is sent.
2. **Phase 2 — Coach Marks** (post-first-diagram): Triggered after the first diagram renders, regardless of whether the user used a prompt card or typed their own prompt. Uses `react-joyride` in a non-blocking ambient style.

The two phases are **decoupled**. A user who skips the cards and types their own prompt still receives the coach marks. A user who closes the tab before creating a diagram gets the coach marks on their second diagram creation.

---

## Phase 1: Prompt Cards

### Trigger condition
Rendered inside the `ChatInterface` messages area **only when `messages.length === 0`**.

### Layout

The cards live in the scrollable messages area (`flex-1 min-h-0 overflow-y-auto p-4`), above the existing `ModernChatInput`. They replace the empty white space that currently exists before any conversation starts.

```
┌─────────────────────────────────────────┐
│  [Toolbar — existing, unchanged]        │
├─────────────────────────────────────────┤
│                                         │
│       [App logo / icon — small]         │
│   What would you like to diagram?       │  h2, text-xl font-semibold
│   Choose a starting point or describe   │  text-sm text-muted-foreground
│   your own below.                       │
│                                         │
│  ┌──────────────┐  ┌──────────────┐     │
│  │ [Icon]       │  │ [Icon]       │     │
│  │ System Arch  │  │ OAuth Flow   │     │
│  │ ------------ │  │ ------------ │     │
│  │ Microservices│  │ Step-by-step │     │
│  │ with Redis,  │  │ OAuth 2.0    │     │
│  │ PostgreSQL   │  │ sequence     │     │
│  │ & an API GW  │  │ diagram      │     │
│  └──────────────┘  └──────────────┘     │
│                                         │
│  ┌──────────────┐  ┌──────────────┐     │
│  │ [Icon]       │  │ [Icon]       │     │
│  │ Flowchart    │  │ ER Diagram   │     │
│  │ ------------ │  │ ------------ │     │
│  │ Simple login │  │ Blogging     │     │
│  │ flow with    │  │ platform     │     │
│  │ error paths  │  │ with posts,  │     │
│  │              │  │ users, tags  │     │
│  └──────────────┘  └──────────────┘     │
│                                         │
│  ┌──────────────┐  ┌──────────────┐     │
│  │ [Icon]       │  │ [Icon]  ↑    │     │
│  │ UML Class    │  │ Upload Code  │     │  ← dashed border
│  │ ------------ │  │ ------------ │     │
│  │ Social media │  │ Generate     │     │
│  │ platform     │  │ architecture │     │
│  │ class diagram│  │ from your    │     │
│  │              │  │ codebase     │     │
│  └──────────────┘  └──────────────┘     │
│                                         │
├─────────────────────────────────────────┤
│  [ModernChatInput — existing, unchanged]│
└─────────────────────────────────────────┘
```

### The 6 Prompt Cards

| # | Title | Icon (lucide) | Prompt text (auto-submitted on click) | Notes |
|---|-------|--------------|--------------------------------------|-------|
| 1 | System Architecture | `Server` | `Create diagram for React Frontend talks to Node API. API uses Redis and Postgres. Everything runs in Docker` | we should automatically enable icons |
| 2 | OAuth Sequence | `GitBranch` | `Draw a sequence diagram showing how a user logs in using OAuth` | — |
| 3 | Login Flowchart | `GitMerge` | `Create a flowchart for Simple login flow: User enters credentials (username and password) in Login Form. Submit to Validate Credentials step. If credentials are valid, route to Success -> Redirect to Dashboard. If invalid, route to Failure -> Show Error Message, then back to Login Form to retry.` | — |
| 4 | ER Diagram | `Database` | `Generate an ER diagram for a blogging platform with users, posts, comments, tags` | — |
| 5 | UML Class Diagram | `Layers` | `Create a UML class diagram for a social media platform with User, Post, Comment, Like Follow classes with their attributes and relationships` | — |


### Card anatomy

Each card (except Upload) has:
- **Icon** — lucide icon at top-left, `w-5 h-5 text-primary/70`
- **Title** — `text-sm font-semibold text-foreground`, 2–3 words
- **Description** — `text-xs text-muted-foreground leading-relaxed`, 1–2 lines, shows a condensed hint of what will be generated
- **Hover state** — `border-primary/40 bg-primary/5` transition, cursor pointer
- **Active/press state** — `scale-[0.98]` for tactile feedback

The Upload card additionally:
- Uses `border-dashed` instead of `border-solid`
- Shows an `Upload` icon
- Has description: "Generate architecture from your repo"
- On click: calls `onTriggerCodeUpload()` directly, does NOT submit text

### Interaction behaviour

- **Click on prompt card (1–5):** Calls `setInput(promptText)` then immediately calls `handleSubmit()` — single click, no two-step. The card click should feel instant.
- **Click on Upload card (6):** Calls `onTriggerCodeUpload()` — opens `CodeUploadDialog`.
- **User types in input and sends:** Cards disappear naturally because `messages.length > 0`.
- **Cards NEVER reappear** once a message exists. No need to persist this in DB — `messages.length === 0` is the sole condition.

### New component: `ChatEmptyState`

**File:** `src/components/chat/ChatEmptyState.tsx`

```tsx
interface ChatEmptyStateProps {
  onPromptSelect: (prompt: string) => void;   // sets input + submits
  onCodeUpload: () => void;                   // opens CodeUploadDialog
}
```

**Usage in `ChatInterface.tsx`:**

In the messages area `div`, before the `messages.map(...)`:

```tsx
{messages.length === 0 && (
  <ChatEmptyState
    onPromptSelect={onPromptSelect}
    onCodeUpload={onTriggerCodeUpload}
  />
)}
```

`ChatInterface` receives a new prop:
```tsx
onPromptSelect: (prompt: string) => void;
```

**Usage in `DiagramChatPage.tsx`** — pass `onPromptSelect` to `ChatInterface`:

```tsx
onPromptSelect={(prompt) => {
  chatInterface.setInput(prompt);
  // Use a synthetic submit event or call append directly
  chatInterface.append({ role: 'user', content: prompt });
}}
```

Use `append` (already exposed by `useChatInterface`) rather than `setInput + handleSubmit` — it bypasses the form event and submits directly.

### Mobile behaviour

On viewports `< 768px` (use existing `isMobileViewport` utility from `src/lib/breakpoints.ts`):
- Stack to 1 column
- Show only 4 cards: System Architecture, Login Flowchart, ER Diagram, Upload Code
- Cards should fit above the fold without scrolling

---

## Phase 2: Coach Marks

### Library

**`react-joyride`** — already a common choice for Next.js / React apps.

Install:
```bash
npm install react-joyride
```

`react-joyride` works well with Next.js App Router with a small caveat: the `Joyride` component must be rendered client-side only (use dynamic import with `ssr: false` or a `useEffect` guard). The component itself is already a client component so this is straightforward.

### Trigger condition

Coach marks fire after the diagram **SVG first renders** on the diagram chat page (`onDiagramRendered`), with a short delay (~800ms) so the layout settles.

**Eligibility (server, no `localStorage`, no extra user column):** The diagram page loads **`getUserSavedDiagramCount(userId)`** — count of `Diagram` rows in workspaces owned by that user. The tour is **not** armed when **`savedDiagramCount > 0`**. Only users who have **never saved a diagram** (`count === 0`) may see the tour when the first SVG renders on that visit.

**Note:** Finishing or skipping the tour is **not** persisted, but once the user saves a diagram the count is no longer zero, so the tour does not run on later visits.

**Fallback:** If the user closes the tab before any SVG renders, nothing runs until the next session when a diagram compiles successfully.

### DOM / layout (why some steps were missing)

- **Chat targets (icons, attach):** After a successful generation, `useChatInterface` switches the middle panel to **code** view, which **unmounts** `ChatInterface` / `ModernChatInput`. Those buttons have no `id` in the tree until the user is back in **chat** view. Before starting Joyride, `DiagramChatPage` sets **`viewMode` to `chat`**. On viewports **&lt; lg**, it also sets **`mobileView` to `chat`** so the chat column is not `hidden` (otherwise the spotlight can target nodes that are not visible).
- **Color theme:** The toolbar hides the palette when `colorTheme` is null (new diagram before DB theme id). The header passes **`diagramColorThemeId ?? selectedColorTheme`** so the picker matches the user’s effective theme and the coach step can target `#onboarding-color-theme-*`.
- **Convert to Mermaid:** The **export** menu step mentions Mermaid (and Draw.io) among formats; the **last** step (`#onboarding-sidebar-convert-mermaid`, desktop only) highlights converting to Mermaid via the sidebar — hidden on &lt; `lg`, so that sidebar step is skipped on small screens.
- **Toolbar targets** use `-mobile` / `-desktop` suffixes where the header renders two toolbars (see `buildCoachMarkSteps`).

### Coach mark steps (canonical list)

Source of truth for titles, body copy, order, and selectors: **`src/lib/constants/onboarding-coach-marks.ts`** (`buildCoachMarkSteps`).

| # | Area | Target id (pattern) |
|---|------|---------------------|
| 1 | Chat input | `#onboarding-icons-toggle` |
| 2 | Chat input | `#onboarding-code-upload` (repo / code upload) |
| 3 | Chat input | `#onboarding-diagram-type` (`DiagramTypeSelector`) |
| 4 | Chat input | `#onboarding-attach-file` |
| 5 | Toolbar | `#onboarding-color-theme-mobile` / `…-desktop` |
| 6 | Toolbar | `#onboarding-direction-mobile` / `…-desktop` |
| 7 | Toolbar | `#onboarding-layout-engine-mobile` / `…-desktop` |
| 8 | Toolbar | `#onboarding-look-mobile` / `…-desktop` |
| 9 | Toolbar | `#onboarding-font-size-mobile` / `…-desktop` |
| 10 | Canvas header | `#onboarding-publish-mobile` / `…-desktop` (`PublishControl`) |
| 11 | Canvas header | `#onboarding-export-mobile` / `…-desktop` (`ExportMenu`) — copy mentions SVG, PNG, Draw.io, Mermaid |
| 12 | Left sidebar | `#onboarding-sidebar-convert-mermaid` (desktop; skipped if not in DOM) |

Steps whose targets are missing (e.g. sidebar on mobile, or controls hidden until code exists) are **filtered out** before the tour runs.

### Joyride configuration

Implemented in **`src/components/onboarding/OnboardingCoachMarks.tsx`**: dynamic `import('react-joyride')` with `ssr: false`, `continuous`, `onEvent` for finish/skip, `skipBeacon: true` per step in `buildCoachMarkSteps`, and a short delay before resolving targets so chat/toolbar nodes are mounted.

### Callback handler

```tsx
// react-joyride v3: use `onEvent`; on FINISHED / SKIPPED call `setRunCoachMarks(false)`.
// No persistence — eligibility next time is still driven by `savedDiagramCount` from the server.
```

### SSR safety (Next.js App Router)

`react-joyride` accesses `window` internally. Wrap the component:

```tsx
// Option A: dynamic import (preferred)
const Joyride = dynamic(() => import('react-joyride'), { ssr: false });

// Option B: render guard in the component
const [isMounted, setIsMounted] = useState(false);
useEffect(() => setIsMounted(true), []);
// then: {isMounted && <Joyride ... />}
```

Use Option A — cleaner and zero flash.

### Placement in the component tree

The `Joyride` component should live in **`DiagramChatPage.tsx`** — it's the parent that owns both the canvas and the chat panel, so it can target elements in both halves of the layout. 

State needed in `DiagramChatPage`:

```tsx
const [runCoachMarks, setRunCoachMarks] = useState(false);
const hasLaunchedCoachMarksRef = useRef(false);
```

Trigger location — in the existing `onDiagramRendered` callback (or wherever SVG is first set to non-null). The diagram page passes **`savedDiagramCount`** from **`getUserSavedDiagramCount(userId)`** (see `src/prisma/userFunctions.ts`).

```tsx
// Inside onDiagramRendered (after fitToPage)
if (!hasLaunchedCoachMarksRef.current) {
  if (savedDiagramCount > 0) return; // suppress tour once user has any saved diagram
  hasLaunchedCoachMarksRef.current = true;
  setTimeout(() => setRunCoachMarks(true), 800);
}
```

---

## ID attributes (summary)

| Location | ID pattern |
|----------|------------|
| `ModernChatInput` | `onboarding-icons-toggle`, `onboarding-attach-file`, `onboarding-code-upload` |
| `DiagramTypeSelector` (via prop) | `onboarding-diagram-type` |
| `ExportMenu` trigger | `onboarding-export-mobile` / `onboarding-export-desktop` |
| `DiagramCanvasToolbar` | `onboarding-font-size-*`, `onboarding-color-theme-*`, `onboarding-direction-*`, `onboarding-layout-engine-*`, `onboarding-look-*` |
| `DiagramEditorSidebar` Mermaid control | `onboarding-sidebar-convert-mermaid` |

---

## Files to create / modify

### New files
| File | Purpose |
|------|---------|
| `src/components/chat/ChatEmptyState.tsx` | Prompt cards component |

### Modified files
| File | Change |
|------|--------|
| `src/components/chat/ChatInterface.tsx` | Add `onPromptSelect` prop; render `<ChatEmptyState>` when `messages.length === 0` |
| `src/components/DiagramChatPage.tsx` | Pass `onPromptSelect` to `ChatInterface`; add `OnboardingCoachMarks` / Joyride; pass `savedDiagramCount` from diagram page; trigger from `onDiagramRendered` |
| `src/app/diagram/[id]/page.tsx` | Load `getUserSavedDiagramCount` and pass `savedDiagramCount` into `DiagramChatPage` |
| `src/components/chat/ModernChatInput.tsx` | Onboarding ids on icons, attach, code upload; pass `triggerId` to `DiagramTypeSelector` |
| `src/components/chat/DiagramTypeSelector.tsx` | Optional `triggerId` prop on trigger button |
| `src/components/canvas/DiagramCanvasToolbar.tsx` | Suffixed ids on font, color, direction, layout engine, look controls |
| `src/components/canvas/ExportMenu.tsx` | Suffixed id on export trigger |
| `src/components/diagram-editor/DiagramEditorSidebar.tsx` | `onboarding-sidebar-convert-mermaid` on Mermaid toolbar button |
| `src/lib/constants/onboarding-coach-marks.ts` | `buildCoachMarkSteps` order and copy |

---

## Data flow diagram

```
User lands on /diagram (new diagram, no messages)
        │
        ▼
ChatInterface: messages.length === 0
        │
        ▼
ChatEmptyState renders (prompt cards + upload card)
        │
    ┌───┴──────────────────────────┐
    │ User clicks prompt card      │ User clicks Upload card
    │                              │
    ▼                              ▼
DiagramChatPage.onPromptSelect()  onTriggerCodeUpload()
calls chatInterface.append()      opens CodeUploadDialog
        │
        ▼
AI streams response → D2 code extracted → SVG compiled
        │
        ▼
onDiagramRendered() fires (first time)
        │
        ▼
savedDiagramCount from server (arm tour only if count === 0; implemented as skip when count > 0)
        │
        ▼
setTimeout(800ms) → setRunCoachMarks(true)
                                     │
                                     ▼
                    Joyride spotlight Step 1: Icons toggle
                                     │
                              User clicks Next
                                     │
                                     ▼
                    Joyride spotlight Step 2: Attach image/document
                                     │
                              User clicks Next
                                     │
                                     ▼
                    Joyride spotlight Step 3: Export button
                                     │
                              User clicks Next
                                     │
                                     ▼
                    Joyride spotlight Step 4: Font size control
                                     │
                              User clicks Next
                                     │
                                     ▼
                    Joyride spotlight Step 5: Color theme picker
                                     │
                              User clicks Next
                                     │
                                     ▼
                    Joyride spotlight Step 6: Convert to Mermaid
                                     │
                       User clicks Done or Skip
                                     │
                                     ▼
                    setRunCoachMarks(false)  (no DB / localStorage write)
```

---

## Edge cases

| Scenario | Behaviour |
|----------|-----------|
| User skips cards, types own prompt | `onDiagramRendered` still fires → coach marks still show |
| User closes tab after cards but before diagram | Tour not started; next successful SVG render may arm tour if `savedDiagramCount` is still 0 |
| User has any saved diagram(s) | `savedDiagramCount > 0` → tour not armed |
| User finishes tour before first save (`count` still 0) | No persistence for “completed”; reload may show tour again until they save once |
| Mobile viewport | Prompt cards: 1 column, 4 cards. Coach marks: Joyride handles mobile placement automatically |
| Target element not in DOM (e.g. canvas not mounted) | Joyride skips to next step if target not found. Acceptable for the export button which only exists after diagram renders |

---

## Implementation order

1. Install `react-joyride` (`npm install react-joyride`)
2. Create `ChatEmptyState.tsx` with the 6 cards
3. Wire `ChatEmptyState` into `ChatInterface` with the `onPromptSelect` prop
4. Wire `onPromptSelect` in `DiagramChatPage` using `chatInterface.append()`
5. Add the 3 `id` attributes to their respective buttons
6. Add `Joyride` to `DiagramChatPage` with the trigger logic
7. Test: brand-new user (`savedDiagramCount` 0 → tour after first SVG), returning user (`savedDiagramCount > 0` → no tour)

---

## Design decisions and rationale

**Why `append()` and not `setInput() + handleSubmit()`**  
`append` (from `useChatInterface`) submits directly to the AI SDK without needing a synthetic form event. It's the correct programmatic API for this use case. `setInput` only updates the textarea — you'd still need to simulate form submission which is fragile.

**Why diagram count and not a dedicated “tour completed” column**  
Eligibility is derived from **`getUserSavedDiagramCount`**: no extra `Users` field, no `localStorage`. Users who have saved at least one diagram do not get the tour. Trade-off: a user who completes or skips the tour but has not saved yet (`count` still 0) may see it again on reload until their first save.

**Why ~12 coach mark steps**  
The tour walks chat controls (icons, repo upload, diagram type, attach), canvas toolbar (color, direction, layout engine, look, font), header (publish, export), then sidebar Mermaid on desktop. Many of these are easy to miss in the UI; the tour is non-blocking so users can skip anytime. Steps whose targets are absent (e.g. sidebar on small screens) are dropped automatically.

**Why `react-joyride` over a custom solution**  
Joyride handles: scroll-into-view for off-screen targets, portal rendering to avoid z-index issues, spotlight clipping with border-radius, keyboard navigation (Esc to skip), and ARIA compliance. Building this from scratch would take 3–5x longer for the same result.

**Why `disableBeacon: true` on all steps**  
Beacons (the pulsing circles that appear before a step is active) create visual noise when multiple steps have beacons simultaneously. Since this is a sequential tour triggered at a specific moment, beacons add no value and distract from the diagram the user just created.
