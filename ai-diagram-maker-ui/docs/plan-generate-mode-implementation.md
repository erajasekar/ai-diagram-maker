# Plan / Generate Mode Implementation

## Problem Statement

Two core issues:
1. When the AI asks clarifying questions instead of generating a diagram, users who expected a diagram are disappointed.
2. When the AI generates a diagram that doesn't match expectations, users abandon the app.

## Solution: Two-Phase Workflow

Introduce **Plan mode** (default for new diagrams) and **Generate mode** as distinct interaction modes. Plan mode produces a structured, editable plan at low cost. Generate mode always produces a D2 diagram -- using the plan as context if available.

### Design Principles

1. **One-click "Generate Diagram" button**: The "Generate" button in the plan viewer triggers generation automatically -- appending the plan as system context and sending a synthetic user message.
2. **Auto-save plans**: When the AI generates a plan, auto-create/update the `DiagramPlan` record. The `Diagram` record is only created when the user clicks "Generate".
3. **Smart mode defaults**: Default to Plan mode for brand-new diagrams, Generate mode for diagrams that already have D2 code.
4. **ASCII diagrams**: Instruct the AI to use only small ASCII diagrams (under 10 lines) and only when they genuinely clarify structure.
5. **No plan versioning initially**: Plans are working documents stored as a single text field in a dedicated `DiagramPlan` table.

### Cost Savings

| Mode | System prompt size | Approx tokens |
|------|--------------------|---------------|
| Current (always) | `DIAGRAM_SYSTEM_PROMPT` (85 lines) + `D2_LANGUAGE_INSTRUCTIONS` (1934 lines) | ~12-15K tokens |
| Plan mode | `PLAN_SYSTEM_PROMPT` (~60 lines) only | ~800-1K tokens |
| Generate mode | `GENERATE_SYSTEM_PROMPT` + `D2_LANGUAGE_INSTRUCTIONS` | ~12-15K tokens |

Plan mode saves ~90% of system prompt tokens. Plan + Generate together costs marginally more than a single direct generation but produces significantly better results.

---

## Phase Overview

| Phase | Scope | Status |
|-------|-------|--------|
| [Phase 1](#phase-1-database-schema) | Database schema (`DiagramPlan` model) | Pending |
| [Phase 2](#phase-2-server-side-mode-aware-pipeline) | Server-side mode-aware pipeline (types, system prompts, request processor, tools, API route) | Pending |
| [Phase 3](#phase-3-prisma-functions--server-actions) | Prisma functions and server actions for plan persistence | Pending |
| [Phase 4](#phase-4-client-state--hooks) | Client-side state management (`usePlanManager`, `useChatInterface` changes) | Pending |
| [Phase 5](#phase-5-ui-components) | UI components (`PlanViewer`, `PlanViewerToolbar`, mode toggle) | Pending |
| [Phase 6](#phase-6-page-integration--wiring) | Page integration -- wire everything in `DiagramChatPage` | Pending |
| [Phase 7](#phase-7-mock-responses--testing) | Mock responses and testing | Pending |

---

## Phase 1: Database Schema

**Goal**: Create the `DiagramPlan` table and update related models.

### New model: `DiagramPlan`

Add to `prisma/schema.prisma`:

```prisma
model DiagramPlan {
  id            String    @id @default(cuid())
  userId        String
  workspaceId   String
  diagramId     String?   @unique    // nullable until diagram is generated
  content       String    @db.Text   // markdown plan text
  status        String    @default("draft") // draft | approved | generating | completed
  title         String?              // working title from plan phase
  createdAt     DateTime  @default(now()) @db.Timestamptz(6)
  updatedAt     DateTime  @updatedAt @db.Timestamptz(6)

  user          Users     @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace     Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  diagram       Diagram?  @relation(fields: [diagramId], references: [id], onDelete: SetNull)

  @@index([userId, updatedAt])
  @@index([workspaceId])
  @@index([diagramId])
}
```

### Update existing models

Add reverse relations:

- `Diagram`: add `plan DiagramPlan?`
- `Users`: add `diagramPlans DiagramPlan[]`
- `Workspace`: add `diagramPlans DiagramPlan[]`

### Why a separate table

- Plans can exist before a diagram (`diagramId` is nullable)
- Plans have their own lifecycle (draft -> approved -> generating -> completed)
- Keeps the `Diagram` model focused on diagram concerns
- Follows existing patterns (`DiagramRevision`, `DiagramConversation`, `PublishedDiagram`)

### After schema update

Run: `npx prisma generate` then `npm run db:create-migration`

---

## Phase 2: Server-Side Mode-Aware Pipeline

**Goal**: Make the chat API pipeline mode-aware so it uses different system prompts and tools based on `interactionMode`.

### 2.1 Add `InteractionMode` type

File: `src/lib/diagram-types.ts`

```typescript
export type InteractionMode = 'plan' | 'generate';
```

### 2.2 Create plan system prompt

File: `src/config/plan-system-prompt.ts`

Lightweight prompt (~60 lines) that instructs the AI to:
- Analyze the user's request and produce a structured diagram plan
- Use the `ask_clarifying_question` tool when the request is truly ambiguous
- Output the plan as clean markdown with sections: Overview, Components, Relationships, Layout Notes
- Include small ASCII diagrams only when they clarify structure (keep under 10 lines)
- Never output D2 code or reference D2 syntax
- Focus on what the diagram will contain, not how it will be coded

### 2.3 Create generate system prompt

File: `src/config/generate-system-prompt.ts`

Modified version of the current `DIAGRAM_SYSTEM_PROMPT` (~50 lines) that:
- Removes all clarifying question logic (sections 2, "When to Ask", tool references)
- Instructs the AI to always generate a D2 diagram using its best interpretation
- Adds a section for "Plan Context" handling -- when a plan is provided, follow it closely
- Keeps the core D2 output format rules (```d2 blocks, mandatory title, etc.)

### 2.4 Modify `ChatRequestProcessor`

File: `src/lib/server/chat-request-processor.ts`

- Add `interactionMode?: InteractionMode` and `planContent?: string` to `ChatRequest` interface
- Modify `generateSystemMessages()` to accept `interactionMode`:
  - **Plan mode**: Use `PLAN_SYSTEM_PROMPT` only (skip `getD2LanguageInstructions` entirely)
  - **Generate mode**: Use `GENERATE_SYSTEM_PROMPT` + `getD2LanguageInstructions` + optional plan context block
  - **Edit mode** (existing diagram with `diagramId`): Unchanged behavior (current `DIAGRAM_SYSTEM_PROMPT`)
- Modify `processRequest()` to pass mode through

### 2.5 Update `getToolsForContext`

File: `src/lib/server/ai-tools.ts`

- Accept `interactionMode` parameter:
  - **Plan mode**: Enable `ask_clarifying_question` tool
  - **Generate mode**: Disable all tools (always generate, no questions)
  - **Edit mode**: No tools (unchanged)

### 2.6 Update `ChatResponseService` and API route

Files: `src/lib/server/chat-response-service.ts`, `src/app/api/chat/route.ts`

- Accept `interactionMode` in `generateStreamingResponse()`
- Parse `interactionMode` and `planContent` from request body in the API route
- Pass through the full pipeline

---

## Phase 3: Prisma Functions & Server Actions

**Goal**: Create the data access and server action layers for plan persistence.

### 3.1 Create `planFunctions.ts`

File: `src/prisma/planFunctions.ts`

Functions:
- `createPlan(userId, workspaceId, content, title?)` -- insert `DiagramPlan`
- `updatePlan(planId, content, status?)` -- update content and/or status
- `findPlanById(planId)` -- single plan lookup
- `findPlanByDiagramId(diagramId)` -- get plan for a diagram (via unique `diagramId`)
- `findUserPlans(userId, workspaceId?)` -- list plans for dashboard
- `linkPlanToDiagram(planId, diagramId)` -- set the `diagramId` FK after generation
- `deletePlan(planId)` -- cleanup

### 3.2 Create plan server actions

File: `src/app/actions/plan-actions.ts`

Actions:
- `createPlanAction(workspaceId, content, title?)` -- creates `DiagramPlan` (auth check inside)
- `updatePlanAction(planId, content, status?)` -- updates plan
- `generateFromPlanAction(planId)` -- creates `Diagram`, links to plan, sets status to `generating`
- `getPlanAction(planId)` -- retrieve plan for loading
- `getWorkspacePlansAction(workspaceId)` -- list plans in workspace
- `deletePlanAction(planId)` -- delete plan

---

## Phase 4: Client State & Hooks

**Goal**: Manage plan state on the client and integrate with the chat pipeline.

### 4.1 Create `usePlanManager` hook

File: `src/hooks/usePlanManager.ts`

State:
- `planContent`, `editablePlanContent`, `isEditingPlan`, `isPlanDirty`
- `streamingPlanContent` (for real-time AI streaming)
- `currentPlanId` (DB record ID)
- `planStatus` (draft | approved | generating | completed)

Actions:
- `savePlan()` -- persists to DB via server action
- `updatePlanLocally(content)` -- local update during editing
- `startEditing()` / `cancelEditing()` / `saveEditing()` -- edit mode management
- `setPlanFromAIResponse(text)` -- called when AI finishes streaming in plan mode
- `resetPlan()` -- clear plan state

### 4.2 Update `useChatInterface`

File: `src/hooks/useChatInterface.ts`

- Accept `interactionModeRef` and `planContentRef` as props
- Include `interactionMode` and `planContent` in the `body` sent to `/api/chat`
- Add plan extraction logic: in plan mode, on `onFinish`, extract plan text and call `onPlanGenerated(content)` callback
- Handle the "Generate from Plan" flow: when triggered, append a user message like "Generate the diagram based on my plan" with `interactionMode: 'generate'` and plan as context
- In plan mode, skip D2 code extraction from AI responses (there won't be any)

---

## Phase 5: UI Components

**Goal**: Build the plan viewer, toolbar, and mode toggle.

### 5.1 `PlanViewer` component

File: `src/components/canvas/PlanViewer.tsx`

A text-optimized component (completely separate from `DiagramCanvas`):
- **View mode**: Renders plan markdown using a markdown renderer (similar to `Streamdown` in chat)
- **Edit mode**: Textarea with the raw markdown, toggled by an Edit button
- **Streaming mode**: Shows plan text as it streams in from the AI
- **Empty state**: Prompt text like "Send a message to start planning your diagram"
- Styled consistently with shadcn/ui and the app theme

### 5.2 `PlanViewerToolbar` component

File: `src/components/canvas/PlanViewerToolbar.tsx`

Toolbar shown above the plan viewer (same position as `DiagramCanvasHeader`):
- "Generate Diagram" primary button (with sparkle icon)
- Edit / Save toggle button
- Plan status indicator badge
- Consistent styling with `DiagramCanvasHeader`

### 5.3 Mode toggle in `ChatPanelToolbar`

File: `src/components/chat/ChatPanelToolbar.tsx`

- Add a `Plan | Generate` segmented toggle (using shadcn `Tabs` or custom segmented control)
- Position alongside or near the existing Chat/Code toggle
- Only shown for new/plan-phase diagrams (hidden when editing existing diagram with code)
- Calls `onInteractionModeChange(mode)` callback

---

## Phase 6: Page Integration & Wiring

**Goal**: Wire everything together in `DiagramChatPage`.

### 6.1 State management in `DiagramChatPage`

File: `src/components/DiagramChatPage.tsx`

- Add `interactionMode` state (default: derived from diagram/plan state)
- Initialize `usePlanManager` hook
- Pass `interactionModeRef` to `useChatInterface`
- Wire `onPlanGenerated` callback from chat hook to plan manager
- Wire `onInteractionModeChange` from toolbar to state

### 6.2 Conditional canvas rendering

In the right panel of `DiagramChatPage`:
- When in plan mode (or plan exists without D2 code): render `PlanViewerToolbar` + `PlanViewer`
- When in generate mode or a compiled diagram exists: render `DiagramCanvasHeader` + `DiagramCanvas`
- `DiagramCanvas` remains completely unchanged
- Follows the same pattern as `ChatInterface` vs `CodeEditor` in the middle panel

### 6.3 "Generate from Plan" flow

When user clicks "Generate Diagram" in `PlanViewerToolbar`:
1. Update plan status to `'generating'`
2. Create `Diagram` record, link to plan
3. Switch `interactionMode` to `'generate'`
4. Trigger chat with plan as context (auto-generated user message)
5. AI generates D2 code following the plan
6. Normal compile/render/save flow
7. Update plan status to `'completed'`
8. Canvas switches to show `DiagramCanvas` with the generated diagram

### 6.4 Smart mode defaults

- New diagram (no plan, no diagram): default to Plan mode
- Loaded diagram with plan + no revisions: default to Plan mode, show plan in viewer
- Loaded diagram with revisions: default to Generate mode, show diagram
- User can always override via the toggle

---

## Phase 7: Mock Responses & Testing

**Goal**: Add development/testing support and verify the full workflow.

### 7.1 Mock responses

File: `src/lib/mocks/mock-responses.ts`

Add plan mode mock responses:
- A mock that generates a structured plan (markdown with components, relationships, layout notes)
- A mock that asks clarifying questions in plan mode
- A mock for the generate-from-plan flow

### 7.2 Testing

- Plan creation, editing, and saving
- Plan -> Generate workflow (one-click generate)
- Mode switching (Plan <-> Generate toggle)
- Resume from saved plan (load plan, continue editing, generate)
- Generate mode without plan (direct diagram generation, no questions)
- Edit mode (existing diagram -- unchanged behavior)
- Credit tracking in plan mode (should be cheaper)
- Streaming plan display in canvas

---

## Architecture Diagrams

### Data Flow

```
User Prompt
    │
    ▼
┌─────────────────┐
│ Interaction Mode │
│   Check          │
└─────┬───────────┘
      │
  ┌───┴───┐
  │       │
  ▼       ▼
Plan    Generate
Mode    Mode
  │       │
  ▼       ▼
Lightweight    Full D2
system prompt  system prompt
(~800 tokens)  (~12K tokens)
  │       │
  ▼       ▼
AI generates   AI generates
plan OR asks   D2 code
questions      (always)
  │       │
  ▼       ▼
Plan in      Diagram in
canvas area  canvas area
  │
  ▼
User clicks
"Generate"
  │
  ▼
Plan sent as context
to Generate mode ──────► D2 diagram
```

### System Prompt Strategy

```
Plan Mode:
  └── PLAN_SYSTEM_PROMPT (~60 lines)

Generate Mode:
  ├── GENERATE_SYSTEM_PROMPT (~50 lines)
  ├── D2_LANGUAGE_INSTRUCTIONS (~1900 lines)
  └── Plan context (if available)

Edit Mode (unchanged):
  ├── DIAGRAM_SYSTEM_PROMPT (85 lines)
  ├── D2_LANGUAGE_INSTRUCTIONS (~1900 lines)
  └── Modification instructions + current D2 code
```

### Database Model

```
DiagramPlan (new)
  ├── id
  ├── userId ──────► Users
  ├── workspaceId ─► Workspace
  ├── diagramId? ──► Diagram (nullable, unique)
  ├── content (markdown text)
  ├── status (draft | approved | generating | completed)
  ├── title?
  ├── createdAt
  └── updatedAt

Diagram (existing, add reverse relation)
  └── plan? ──► DiagramPlan
```
