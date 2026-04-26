# Clarifying Questions UX Analysis: Chat vs. Canvas

## Context

The app asks clarifying questions (with multiple-choice answers) before generating a diagram. The current implementation embeds all questions simultaneously inside an assistant chat bubble as a `ClarifyingQuestionCard`. This analysis evaluates whether to keep questions in the chat panel or move them to the central canvas area.

---

## The Core Problem

The current design has the `ClarifyingQuestionCard` embedded *inside* a narrow assistant chat bubble. Multiple questions with 2–4 labeled choices each, stacked vertically inside a constrained bubble, creates visual noise and feels cramped. That is the real problem — not the location.

---

## Option A: Move to Canvas

### Pros
- Abundant horizontal space to lay out choices side by side
- Can feel more immersive and visually impressive

### Cons
- **Proximity violation** — the question originates in the left panel; answering it in the center panel forces the user's eye to travel between two spaces without clear reason
- **Semantic conflict** — the canvas has a single job: show the diagram. Inserting a Q&A UI there makes its role ambiguous
- **Temporal confusion** — if a diagram already exists, overlaying questions on it creates a jarring context switch. If no diagram exists yet, a large empty canvas with a few floating questions feels like too much space for too little content
- **No precedent in the genre** — v0, Cursor, Claude, Copilot Chat all handle structured interactions in the chat panel. Deviating from this without a strong reason creates an unfamiliar and harder-to-learn pattern
- **Disconnects the conversation flow** — the user asked in chat, the AI asks back in chat, but then the user interacts in a completely different surface. That is a broken loop

**Verdict: Do not move to canvas.** The space gain is real, but the cost in mental model clarity is too high.

---

## Option B: Keep in Chat — Recommended

### Pros
- Preserves the conversational loop (ask → AI responds → user answers → AI proceeds)
- Matches the established mental model from every major AI tool on the market
- Works across all screen sizes and panel widths
- Keeps focus on the canvas for its actual job

### Cons
- Currently cramped — needs redesign
- All questions shown simultaneously = cognitive overload before any answer is given

The cons are fully addressable with design improvements. The pros are structural.

---

## How to Fix the Chat UX

The real fix is to break out of two current design constraints: the bubble width, and showing all questions at once.

### 1. Use a Step-by-Step Conversational Flow (Highest Impact)

Instead of dumping all questions into one card, display them one at a time as part of the natural conversation. Each question appears as its own assistant message. When the user picks an answer, it appears as a styled user bubble, and the next question follows.

This is exactly how Linear's onboarding bot, Typeform inside chat, and modern AI workflows handle multi-step input. It feels natural, never cluttered, and each question gets the user's full attention.

**Flow:**
```
AI:  "Before generating, a couple of quick questions."
AI:  [Question 1 + 2–4 choices as chips]
User: [Taps choice — it appears as a user message: "Detailed (15+ nodes)"]
AI:  [Question 2 + choices]
User: [Picks answer]
AI:  "Got it, generating your diagram..."
```

This is the single most impactful change. It turns a wall of choices into a natural back-and-forth.

### 2. Break the Card Out of the Bubble Width Constraint

If keeping all questions visible simultaneously (for power users who prefer to scan everything upfront), the card should **not** inherit the max-width of the chat bubble. It should span the full width of the chat panel (minus padding). This gives choices room to breathe and sit side by side rather than wrapping aggressively.

The assessment text and the "Generate Diagram" button anchor the card at top and bottom. Questions sit in a scrollable middle section if there are many.

### 3. Use Horizontal Choice Layout Per Question

Each question's choices should be arranged in a **2-column grid or horizontal row**, not a wrapping flexbox of variable-width chips. This gives every choice equal visual weight, makes scanning faster, and prevents the jagged uneven layout that wrapping chips create.

### 4. Reduce Visual Hierarchy Noise

The `why` text (explaining why the question matters) adds a third line of text per choice. Good intent, but for 3 questions × 4 choices it creates a wall of text. Move the `why` text to a **tooltip or collapsed detail** — accessible on hover or tap, but not visible by default.

### 5. Progress Indicator

If using the step-by-step flow, a small "Question 2 of 3" label above the question card gives the user orientation and reduces anxiety about how many more questions remain. A small touch that makes the experience feel considered.

---

## Summary Recommendation

**Keep clarifying questions in the chat panel. Switch from an all-at-once card to a step-by-step one-question-at-a-time conversational flow.**

This eliminates clutter entirely without any spatial compromise. The canvas stays focused on diagrams. The chat stays focused on conversation. The user never has to look in two places at once. And the interaction pattern will feel immediately familiar to anyone who has used a modern AI tool.

The other improvements (wider card, 2-column choices, tooltip for `why` text, progress indicator) are worth doing regardless of whether you go step-by-step or all-at-once, but **step-by-step is the architectural choice with the biggest UX payoff**.

---

## Improvement Priority

| Change | Impact | Effort |
|---|---|---|
| Step-by-step one-question-at-a-time flow | High | Medium |
| Full-panel-width card (break out of bubble max-width) | High | Low |
| 2-column grid for choices | Medium | Low |
| Tooltip for `why` text | Medium | Low |
| Progress indicator ("Question 2 of 3") | Low | Low |
