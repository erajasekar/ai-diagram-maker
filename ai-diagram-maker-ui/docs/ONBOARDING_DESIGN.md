# Onboarding Design: Prompt Cards + Coach Marks

**Status:** Design approved, pending implementation  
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

Coach marks fire **once**, after the first diagram the user has ever created finishes rendering (i.e., SVG is non-null for the first time).

Persistence: store completion in `localStorage` with key `onboarding_coach_marks_v1`. Check on mount — if key exists and value is `"done"`, skip entirely.

```ts
// On DiagramChatPage mount
const hasSeenCoachMarks = localStorage.getItem('onboarding_coach_marks_v1') === 'done';

// After first diagram renders
if (!hasSeenCoachMarks) {
  setRunCoachMarks(true);
}

// On tour complete/skip
localStorage.setItem('onboarding_coach_marks_v1', 'done');
```

**Fallback for users who never create a diagram in session 1:** The trigger fires on `firstDiagramEver === true` — determined by checking if `messages` went from 0 to >0 and a valid SVG was produced. If the user closes the tab before that happens, the localStorage key is never written, so the tour fires on their next diagram creation.

### The 6 Coach Mark steps

These are the features with the highest wow-factor that are invisible without guidance. Steps are kept concise to minimise fatigue.

**Step 1 — Icon Toggle (in `ModernChatInput`)**

Target: The `ImagePlus` button in `ModernChatInput`'s bottom controls bar.

Add `id="onboarding-icons-toggle"` to that button element.

```
Title: "Add icons to your diagram"
Body:  "Enable this before sending a prompt to automatically add
        visual icons to shapes — great for cloud and system diagrams."
Placement: top
```

**Step 2 — Attach Image or Document (in `ModernChatInput`)**

Target: The file attachment / image upload button in `ModernChatInput`'s bottom controls bar.

Add `id="onboarding-attach-file"` to that button element.

```
Title: "Attach an image or document"
Body:  "Upload a screenshot, whiteboard photo, or document and the AI
        will generate a diagram from it automatically."
Placement: top
```

**Step 3 — Export (canvas header)**

Target: The export button in `DiagramCanvasHeader` (PNG/Mermaid export).

Add `id="onboarding-export"` to that button.

```
Title: "Export your diagram"
Body:  "Download as PNG for presentations, or export as Mermaid
        code to use in GitHub, Confluence, or Notion."
Placement: bottom
```

**Step 4 — Increase Font Size (canvas toolbar)**

Target: The font size control in `DiagramCanvasToolbar`.

Add `id="onboarding-font-size"` to that control element.

```
Title: "Adjust the font size"
Body:  "Make text larger or smaller across the entire diagram —
        useful when preparing slides or sharing screenshots."
Placement: bottom
```

**Step 5 — Change Color Theme (canvas toolbar)**

Target: The color theme / palette picker button in `DiagramCanvasToolbar`.

Add `id="onboarding-color-theme"` to that button.

```
Title: "Change the color theme"
Body:  "Pick from a range of built-in color themes to match your
        brand or presentation style — no manual styling required."
Placement: bottom
```

**Step 6 — Convert to Mermaid (canvas header or export menu)**

Target: The "Convert to Mermaid" button or menu item in `DiagramCanvasHeader`.

Add `id="onboarding-convert-mermaid"` to that element.

```
Title: "Convert to Mermaid"
Body:  "Export your diagram as Mermaid syntax to embed it directly
        in GitHub READMEs, Confluence pages, or Notion docs."
Placement: bottom
```

### Joyride configuration

```tsx
const steps: Step[] = [
  {
    target: '#onboarding-icons-toggle',
    title: 'Add icons to your diagram',
    content: 'Enable this before sending a prompt to automatically add visual icons to shapes — great for cloud and system diagrams.',
    placement: 'top',
    disableBeacon: true,
  },
  {
    target: '#onboarding-attach-file',
    title: 'Attach an image or document',
    content: 'Upload a screenshot, whiteboard photo, or document and the AI will generate a diagram from it automatically.',
    placement: 'top',
    disableBeacon: true,
  },
  {
    target: '#onboarding-export',
    title: 'Export your diagram',
    content: 'Download as PNG for presentations, or export as Mermaid code to use in GitHub, Confluence, or Notion.',
    placement: 'bottom',
    disableBeacon: true,
  },
  {
    target: '#onboarding-font-size',
    title: 'Adjust the font size',
    content: 'Make text larger or smaller across the entire diagram — useful when preparing slides or sharing screenshots.',
    placement: 'bottom',
    disableBeacon: true,
  },
  {
    target: '#onboarding-color-theme',
    title: 'Change the color theme',
    content: 'Pick from a range of built-in color themes to match your brand or presentation style — no manual styling required.',
    placement: 'bottom',
    disableBeacon: true,
  },
  {
    target: '#onboarding-convert-mermaid',
    title: 'Convert to Mermaid',
    content: 'Export your diagram as Mermaid syntax to embed it directly in GitHub READMEs, Confluence pages, or Notion docs.',
    placement: 'bottom',
    disableBeacon: true,
  },
];

<Joyride
  steps={steps}
  run={runCoachMarks}
  continuous={true}
  showProgress={true}
  showSkipButton={true}
  disableOverlayClose={false}
  spotlightClicks={false}           // Don't let spotlight clicks bleed through — user should interact after the tour
  callback={handleJoyrideCallback}
  styles={{
    options: {
      primaryColor: 'var(--primary)',   // matches app theme
      zIndex: 10000,
    },
    tooltip: {
      borderRadius: '12px',
      fontSize: '14px',
    },
    tooltipTitle: {
      fontSize: '15px',
      fontWeight: 600,
    },
    buttonNext: {
      borderRadius: '8px',
      padding: '8px 16px',
    },
    buttonSkip: {
      color: 'var(--muted-foreground)',
    },
    spotlight: {
      borderRadius: '8px',
    },
  }}
/>
```

### Callback handler

```tsx
const handleJoyrideCallback = (data: CallBackProps) => {
  const { status, type } = data;
  const finishedStatuses: string[] = [STATUS.FINISHED, STATUS.SKIPPED];

  if (finishedStatuses.includes(status)) {
    setRunCoachMarks(false);
    localStorage.setItem('onboarding_coach_marks_v1', 'done');
  }
};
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

Trigger location — in the existing `onDiagramRendered` callback (or wherever SVG is first set to non-null):

```tsx
// Inside the effect/callback that fires when diagram SVG becomes available
if (!hasLaunchedCoachMarksRef.current) {
  const hasSeen = localStorage.getItem('onboarding_coach_marks_v1') === 'done';
  if (!hasSeen) {
    // Small delay so the canvas animation settles before spotlight appears
    setTimeout(() => setRunCoachMarks(true), 800);
    hasLaunchedCoachMarksRef.current = true;
  }
}
```

---

## ID attributes to add (summary)

These `id` attributes need to be added to existing components so Joyride can target them. They are the only changes required to existing components for Phase 2.

| Component | Element | ID to add |
|-----------|---------|-----------|
| `src/components/chat/ModernChatInput.tsx` | `ImagePlus` toggle button (~line 211) | `id="onboarding-icons-toggle"` |
| `src/components/chat/ModernChatInput.tsx` | File/image attachment button | `id="onboarding-attach-file"` |
| `src/components/canvas/DiagramCanvasHeader.tsx` or equivalent export button | Export button | `id="onboarding-export"` |
| `src/components/canvas/DiagramCanvasToolbar.tsx` | Font size control | `id="onboarding-font-size"` |
| `src/components/canvas/DiagramCanvasToolbar.tsx` | Color theme / palette picker button | `id="onboarding-color-theme"` |
| `src/components/canvas/DiagramCanvasHeader.tsx` or export menu | Convert to Mermaid button/item | `id="onboarding-convert-mermaid"` |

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
| `src/components/DiagramChatPage.tsx` | Pass `onPromptSelect` to `ChatInterface`; add `Joyride` component; add `runCoachMarks` state and trigger logic |
| `src/components/chat/ModernChatInput.tsx` | Add `id="onboarding-icons-toggle"` to icons toggle button; `id="onboarding-attach-file"` to file attachment button |
| `src/components/canvas/DiagramCanvasToolbar.tsx` | Add `id="onboarding-font-size"` to font size control; `id="onboarding-color-theme"` to color theme picker |
| `src/components/canvas/DiagramCanvasHeader.tsx` | Add `id="onboarding-export"` to export button; `id="onboarding-convert-mermaid"` to Convert to Mermaid button/item |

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
Check localStorage('onboarding_coach_marks_v1')
        │
    ┌───┴──────────────────┐
    │ 'done' → skip        │ not set → setTimeout(800ms)
    └──────────────────────┘         │
                                     ▼
                              setRunCoachMarks(true)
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
                    localStorage.setItem('onboarding_coach_marks_v1', 'done')
                    setRunCoachMarks(false)
```

---

## Edge cases

| Scenario | Behaviour |
|----------|-----------|
| User skips cards, types own prompt | `onDiagramRendered` still fires → coach marks still show |
| User closes tab after cards but before diagram | localStorage key not written → coach marks fire on next diagram |
| User creates second diagram (not first session) | localStorage already set → coach marks skipped |
| User clears localStorage | Coach marks run again (acceptable — no server-side tracking needed) |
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
7. Test: new diagram flow, own-prompt flow, returning user flow (set localStorage manually to test skip)

---

## Design decisions and rationale

**Why `append()` and not `setInput() + handleSubmit()`**  
`append` (from `useChatInterface`) submits directly to the AI SDK without needing a synthetic form event. It's the correct programmatic API for this use case. `setInput` only updates the textarea — you'd still need to simulate form submission which is fragile.

**Why localStorage and not DB**  
The coach marks are a one-time UI hint. Persisting in the DB adds a migration, a new column, and an API call for something that provides zero business value in the data warehouse. If a user clears their storage and sees it again once, that's acceptable.

**Why 6 coach mark steps**  
The 6 steps cover features that span both the input side (icons toggle, attach file) and the output side (export, font size, color theme, Mermaid conversion). Each feature is invisible or easy to overlook in the current UI, making the coach marks high-value. Steps are kept focused and the tour is non-blocking, so users can dismiss at any point — keeping the perceived burden low even with 6 steps. Layout engine and direction picker are advanced enough that power users discover them organically; they are intentionally omitted.

**Why `react-joyride` over a custom solution**  
Joyride handles: scroll-into-view for off-screen targets, portal rendering to avoid z-index issues, spotlight clipping with border-radius, keyboard navigation (Esc to skip), and ARIA compliance. Building this from scratch would take 3–5x longer for the same result.

**Why `disableBeacon: true` on all steps**  
Beacons (the pulsing circles that appear before a step is active) create visual noise when multiple steps have beacons simultaneously. Since this is a sequential tour triggered at a specific moment, beacons add no value and distract from the diagram the user just created.
