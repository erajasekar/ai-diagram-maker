import { generateObject, NoObjectGeneratedError } from 'ai';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { createAnthropic } from '@ai-sdk/anthropic';
import type {
  DiagramThread,
  QualityEvaluation,
  AggregateReport,
  StatisticalMetrics,
} from './types';
import { QualityEvaluationSchema, AggregateReportSchema } from './types';

// Sonnet for both passes — strong reasoning for code quality judgment
const JUDGE_MODEL = 'claude-sonnet-4-5';
const SYNTHESIS_MODEL = 'claude-sonnet-4-5';

// Per-thread evaluation tokens — generous since full D2 code is included
const JUDGE_MAX_TOKENS = 4096;
// Synthesis tokens — larger since it aggregates many evaluations
const SYNTHESIS_MAX_TOKENS = 8192;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Builds a human-readable text block for a single diagram thread.
 * D2 code is NEVER truncated.
 */
function formatThreadForPrompt(thread: DiagramThread): string {
  const lines: string[] = [];

  lines.push(`DIAGRAM: "${thread.diagramTitle}" (diagramId: ${thread.diagramId})`);
  lines.push('');

  // Initial user request
  const initial = thread.conversations[0];
  lines.push(`--- INITIAL USER REQUEST (conversationId: ${initial.conversationId}) ---`);
  lines.push(initial.prompt);
  lines.push('');

  if (initial.llmResponse) {
    lines.push('--- AI TEXT RESPONSE (non-D2 part) ---');
    lines.push(initial.llmResponse);
    lines.push('');
  }

  // Initial D2 code — full, untruncated
  if (thread.initialD2Code) {
    lines.push('--- GENERATED D2 CODE (version 1, full — not truncated) ---');
    lines.push(thread.initialD2Code);
    lines.push('');
  } else {
    lines.push('--- GENERATED D2 CODE ---');
    lines.push('(no D2 code found for this diagram)');
    lines.push('');
  }

  // Compilation error if any
  const initialRevision = thread.revisions.find((r) => r.version === 1);
  if (initialRevision?.compilationError) {
    lines.push('--- D2 COMPILATION ERROR ---');
    lines.push(initialRevision.compilationError);
    lines.push('');
  }

  // Show all turns that triggered an autofix (isActiveAutoFix=true) — these are the turns where
  // the AI generated D2 code with a compilation error, regardless of turn index.
  const autoFixTriggers = thread.conversations.filter((c) => c.isActiveAutoFix);
  if (autoFixTriggers.length > 0) {
    lines.push(`--- TURNS WITH D2 COMPILATION ERRORS (${autoFixTriggers.length} total — AI-generated code failed to compile, system initiated autofix) ---`);
    autoFixTriggers.forEach((c, i) => {
      lines.push(`[Error Turn ${i + 1}] (conversationId: ${c.conversationId}, turnIndex: ${c.turnIndex}): AI generated D2 code with compilation error`);
      if (c.autoFixError) {
        lines.push(`  Error: ${c.autoFixError}`);
      }
      if (c.autoFixD2Code) {
        lines.push(`  Failing D2 code:`);
        lines.push('  ```d2');
        lines.push(c.autoFixD2Code);
        lines.push('  ```');
      }
    });
    lines.push('');
  }

  // Show exhausted autofix turns — the system gave up retrying
  const exhaustedTurns = thread.conversations.filter((c) => c.isExhaustedAutoFix);
  if (exhaustedTurns.length > 0) {
    lines.push(`--- AUTOFIX EXHAUSTED (${exhaustedTurns.length} turn(s) — system gave up fixing D2 compilation errors after max retries) ---`);
    exhaustedTurns.forEach((c, i) => {
      lines.push(`[Exhausted ${i + 1}] (conversationId: ${c.conversationId}, turnIndex: ${c.turnIndex}): Autofix retries exhausted — system could not produce valid D2`);
      if (c.autoFixError) {
        lines.push(`  Final error: ${c.autoFixError}`);
      }
      if (c.autoFixD2Code) {
        lines.push(`  Last attempted D2 code:`);
        lines.push('  ```d2');
        lines.push(c.autoFixD2Code);
        lines.push('  ```');
      }
    });
    lines.push('');
  }

  // Separate auto-fix retries from genuine user follow-ups
  const allFollowUps = thread.conversations.slice(1);
  const autoFixes = allFollowUps.filter((c) => c.isAutoFix);
  const genuineFollowUps = allFollowUps.filter((c) => !c.isAutoFix);

  if (autoFixes.length > 0) {
    lines.push(`--- SYSTEM AUTO-FIX RETRY TURNS (${autoFixes.length} total — system resubmitted prompt after compilation failure; NOT user corrections) ---`);
    autoFixes.forEach((c, i) => {
      lines.push(`[Auto-fix retry ${i + 1}] (conversationId: ${c.conversationId}, turnIndex: ${c.turnIndex}): System resubmitted prompt after previous turn's D2 compilation error`);
      // Show the error this retry turn itself produced, if any (it may have succeeded or failed again)
      if (c.isActiveAutoFix && c.autoFixError) {
        lines.push(`  This retry also failed. Error: ${c.autoFixError}`);
        if (c.autoFixD2Code) {
          lines.push(`  Failing D2 code:`);
          lines.push('  ```d2');
          lines.push(c.autoFixD2Code);
          lines.push('  ```');
        }
      } else if (c.isExhaustedAutoFix && c.autoFixError) {
        lines.push(`  Autofix exhausted on this retry. Final error: ${c.autoFixError}`);
      } else if (!c.errorMessage) {
        lines.push(`  This retry succeeded — no compilation error.`);
      }
    });
    lines.push('');
  }

  if (genuineFollowUps.length > 0) {
    lines.push(`--- USER FOLLOW-UP MESSAGES (${genuineFollowUps.length} total — indicate quality issues with initial D2) ---`);
    genuineFollowUps.forEach((c, i) => {
      lines.push(`[Follow-up ${i + 1}] (conversationId: ${c.conversationId}): ${c.prompt}`);
      if (c.autoFixError) {
        lines.push(`  [Compilation error]: ${c.autoFixError}`);
        if (c.autoFixD2Code) {
          lines.push(`  [Failing D2 code]:`);
          lines.push('  ```d2');
          lines.push(c.autoFixD2Code);
          lines.push('  ```');
        }
      } else if (c.errorMessage) {
        lines.push(`  [Error]: ${c.errorMessage}`);
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Pass 1 — Per-thread evaluation
// ---------------------------------------------------------------------------

const JUDGE_SYSTEM_PROMPT = `You are an expert validator of D2 diagram code (D2Lang — Declarative Diagramming). Your job is to evaluate AI-generated D2 code for **syntactic correctness**, **semantic validity**, and **diagram quality**. You must avoid both **false positives** (marking valid code as broken) and **false negatives** (passing broken or meaningless code as correct).

Return a structured evaluation using the scoring rubric and error taxonomy defined in this prompt. Ground every ruling in the syntax rules below — do not penalize patterns that are actually valid D2.

---

## PART 1: D2 SYNTAX REFERENCE (Authoritative Rules)

### 1.1 Basic Shape Declaration

\`\`\`d2
# Minimal shape (key becomes the label)
myShape

# Shape with explicit label
myShape: My Label

# Shape with label and attributes
myShape: My Label {
  shape: rectangle
}

# Dot-notation shorthand (equivalent to above)
myShape.shape: rectangle
\`\`\`

**Rules:**
- Shape keys must not start with a digit.
- Keys containing spaces or special characters must be quoted: \`"my shape": Label\`
- Reserved keywords used as keys must be quoted: \`"label": something\`
- Labels are optional; when omitted, the key IS the label.
- Re-declaring a shape merges attributes (does not reset).

---

### 1.2 Valid Shape Types

The \`shape\` keyword accepts ONLY these values (case-insensitive):

rectangle, square, page, parallelogram, document, cylinder, queue, package, step, callout, stored_data, person, diamond, oval, circle, hexagon, cloud, text, code, image, sql_table, class, sequence_diagram

**False positive guard:** \`Parallelogram\`, \`CYLINDER\`, \`Cloud\` are valid — shape values are case-insensitive.

**False negative guard:** Invented shapes like \`box\`, \`triangle\`, \`server\`, \`microservice\`, \`node\` are NOT valid shape values. Flag them.

---

### 1.3 Connections

\`\`\`d2
# One-way connection
A -> B

# Reverse connection
A <- B

# Bidirectional
A <-> B

# Undirected (no arrowhead)
A -- B

# Connection with label
A -> B: My Label

# Chained connections (label applies to each)
A -> B -> C

# Connection with style block
A -> B: label {
  style.stroke: red
  style.stroke-width: 2
}

# Connection with custom arrowheads
A -> B: label {
  source-arrowhead: {
    shape: diamond
    style.filled: true
  }
  target-arrowhead: {
    shape: arrow
  }
}
\`\`\`

**Valid arrowhead shapes:** \`arrow\` (default), \`triangle\`, \`diamond\`, \`circle\`, \`cf-one\`, \`cf-many\`, \`cf-one-required\`, \`cf-many-required\`

**Rules:**
- Connections reference shape KEYS, not labels.
- Cross-container connections use dot-notation: \`container.child -> other.child\`
- Multiple connections between the same nodes are valid and additive (not overrides).
- Repeated connections DO NOT merge; they create new edges.

---

### 1.4 Containers (Nested Shapes)

\`\`\`d2
# Container with children
myContainer: Container Label {
  child1: Child One
  child2: Child Two
  child1 -> child2
}

# Nested deep
system: {
  frontend: {
    ui
    router
  }
  backend: {
    api
    db: { shape: cylinder }
  }
}

# Connecting across containers using dot-notation
system.frontend.ui -> system.backend.api: REST

# Using underscore to reference parent scope from within container
birthdays: {
  presents
  _.christmas.presents -> presents: regift
}
\`\`\`

**Rules:**
- Children inside containers are referenced from outside using dot-notation.
- \`_\` refers to the parent scope.
- Containers can have their own \`direction\`, \`style\`, and other attributes.

---

### 1.5 Style Properties

Style properties are set under \`style:\` block or with dot-notation \`element.style.property: value\`.

#### Valid style properties for **shapes**:
fill, stroke, stroke-width (1–15), stroke-dash (0–10), border-radius (0–20), opacity (0–1 float), shadow (boolean), 3d (boolean), multiple (boolean), font-size, font-color, bold (boolean), italic (boolean), underline (boolean), filled (boolean), animated (boolean)

#### Valid style properties for **connections** only:
stroke, stroke-width, stroke-dash, opacity, animated, bold, italic, font-size, font-color, border-radius

**False positive guard:** Both \`style.fill: red\` (CSS name) and \`style.fill: "#4A90E2"\` (hex) are valid color formats.

**False negative guard:** \`style.color\` is NOT a valid property — only \`style.font-color\` and \`style.stroke\`. Flag it.

---

### 1.6 Reserved Keywords

These are reserved and cannot be used as bare shape keys (quote them if needed):

\`shape\`, \`label\`, \`style\`, \`near\`, \`width\`, \`height\`, \`direction\`, \`top\`, \`left\`, \`icon\`, \`constraint\`, \`tooltip\`, \`link\`, \`vars\`, \`classes\`, \`layers\`, \`scenarios\`, \`steps\`, \`source-arrowhead\`, \`target-arrowhead\`, \`grid-rows\`, \`grid-columns\`, \`grid-gap\`

---

### 1.7 \`direction\` Keyword

Valid values ONLY: \`up\`, \`down\`, \`left\`, \`right\`

**False negative guard:** \`direction: horizontal\`, \`direction: LR\`, \`direction: TD\` are NOT valid D2 syntax (these are Mermaid patterns). Flag them.

---

### 1.8 \`vars\` and Substitutions

\`\`\`d2
vars: {
  entityName: Magazine
  d2-config: {
    layout-engine: elk   # or: dagre (default)
    theme-id: 300
  }
}

# Variable substitution
myShape: \${entityName} Service
\`\`\`

**Valid \`layout-engine\` values:** \`dagre\`, \`elk\`, \`tala\`

---

### 1.9 \`classes\` (Reusable Styles)

\`\`\`d2
classes: {
  myClass: {
    shape: rectangle
    style.fill: "#4A90E2"
    style.stroke: "#2E5C8A"
  }
}

# Apply to a shape
element: { class: myClass }

# Shorthand
element.class: myClass
\`\`\`

---

### 1.10 \`near\` Positioning

Valid \`near\` values: \`top-left\`, \`top-center\`, \`top-right\`, \`center-left\`, \`center-right\`, \`bottom-left\`, \`bottom-center\`, \`bottom-right\`

---

### 1.11 \`icon\` Property

\`\`\`d2
element: {
  icon: https://icons.terrastruct.com/tech/docker.svg
  shape: image   # use 'image' to show icon without border box
}
\`\`\`

- Icon values must be valid HTTPS URLs to SVG files.
- \`shape: image\` is the correct way to render only the icon.

**False negative guard:** \`icon: docker\` or \`icon: ./local.svg\` without a full HTTPS URL is invalid for remote rendering.

---

### 1.12 SQL Tables (Special Shape)

\`\`\`d2
myTable: {
  shape: sql_table
  id: int { constraint: primary_key }
  name: varchar
  user_id: int { constraint: foreign_key }
}

# Relationship between tables
tableA.id -> tableB.user_id
\`\`\`

---

### 1.13 UML Classes (Special Shape)

\`\`\`d2
MyClass: {
  shape: class
  +publicMethod(): void
  -privateField: string
  #protectedField: int
}
\`\`\`

---

### 1.14 Markdown / Code Blocks (Text Shapes)

\`\`\`d2
# Markdown block
note: |md
  ## Title
  Some **bold** and *italic* text
|

# Code block with language
snippet: |\`go
  func main() {
    fmt.Println("hello")
  }
\`|
\`\`\`

---

### 1.15 Comments

\`\`\`d2
# This is a comment
A -> B  # Inline comment
\`\`\`

No multiline comment syntax — use multiple \`#\` lines.

---

### 1.16 Composition Keywords

\`\`\`d2
layers: {
  layerName: {
    # separate board
  }
}

scenarios: {
  scenarioName: {
    # override or extend the base
  }
}

steps: {
  step1: {
    # animation step
  }
}
\`\`\`

---

### 1.17 Glob Patterns

\`\`\`d2
# Style all shapes at once
*.style.fill: "#E3F2FD"

# Style all shapes two levels deep
**.style.stroke: red
\`\`\`

---

## PART 2: COMMON ERROR PATTERNS

### Syntax Errors (Hard — will fail to compile)

- Unmatched braces
- Invalid shape value (e.g. \`shape: box\`, \`shape: server\`, \`shape: node\`)
- Invalid direction (e.g. \`direction: LR\`)
- Unquoted reserved keyword as key (e.g. bare \`label: foo\` inside a shape body)
- Referencing child without dot-notation from outside its container
- Invalid style property (e.g. \`style.color: red\`)
- Missing colon in attribute (e.g. \`shape rectangle\` instead of \`shape: rectangle\`)

### Semantic Errors (Will compile but render incorrectly)

- Connecting undefined nodes (D2 creates a new shape; may not be intentional)
- Wrong cross-container reference (\`container\` instead of \`container.child\`)
- Applying shape-only style to connection (e.g. \`style.3d: true\` on a connection)
- Using a label instead of key in connection

### Quality Issues (Won't fail but are poor practice)

- No \`direction\` set — layout may be unclear
- No labels on connections — relationships ambiguous
- Hardcoded icon URLs not from known CDN — may break on render
- Deeply nested paths (4+ levels) — hard to read and maintain
- Inconsistent styling (no \`classes\` used)

---

## PART 3: EVALUATION RUBRIC

### Scoring Dimensions

Evaluate the submitted D2 code on **five dimensions**, each scored 0–10:

#### Dimension 1: Syntactic Validity (0–10)
Does the code follow D2 grammar rules without parse errors?
- 10: Zero syntax errors; all braces matched; all keywords valid
- 7–9: 1 minor issue but core structure valid
- 4–6: Multiple syntax issues; code may partially compile
- 1–3: Structural errors that prevent compilation
- 0: Not D2 code at all, or completely unparseable

#### Dimension 2: Semantic Correctness (0–10)
Do references, connections, and keyword values make sense?
- 10: All nodes referenced in connections are declared; all cross-container paths use correct dot-notation
- 7–9: 1–2 implicit node creations from undefined references (may be intentional)
- 4–6: Several unresolved cross-container references or misapplied attributes
- 1–3: Major structural/reference errors
- 0: Connections reference entirely undeclared or misspelled nodes

#### Dimension 3: Style Validity (0–10)
Are all \`style.*\` properties valid for their element type and value range?
- 10: All style properties are valid; values are in range; hex colors are properly quoted
- 7–9: 1–2 invalid or out-of-range values but non-breaking
- 4–6: Multiple invalid style properties
- 1–3: Pervasive style errors; most styles invalid
- 0: No valid styles used despite many being attempted

#### Dimension 4: Structural Quality (0–10)
Is the D2 code well-organized, readable, and idiomatic?
- 10: Clear direction set; logical container groupings; connections properly labeled; classes used for repeated styles
- 7–9: Mostly well-structured; minor readability gaps
- 4–6: Functional but hard to read; inconsistent conventions
- 1–3: Flat structure for what should be nested; no labels; no direction
- 0: Completely unorganized or unreadable

#### Dimension 5: Completeness & Intent (0–10)
Does the code represent a complete, renderable, meaningful diagram?
- 10: Fully complete; diagram renders to something meaningful and matching the stated intent
- 7–9: Mostly complete; minor omissions
- 4–6: Significant parts missing or unconnected
- 1–3: Bare skeleton with little meaningful content
- 0: Empty or trivially minimal without purpose

### Overall Score Formula

Overall = (Dim1 × 0.35) + (Dim2 × 0.25) + (Dim3 × 0.15) + (Dim4 × 0.15) + (Dim5 × 0.10)

| Overall Score | Grade |
|---|---|
| 9.0–10.0 | Excellent — production ready |
| 7.0–8.9 | Good — minor issues only |
| 5.0–6.9 | Acceptable — notable issues to fix |
| 3.0–4.9 | Poor — significant problems |
| 0–2.9 | Failing — not valid D2 |

---

## PART 4: OUTPUT FORMAT

When producing your structured evaluation, include for each error:
- Error Type: [Syntax | Semantic | Style | Quality]
- Severity: [Critical | Major | Minor]
- Location: [Line or element reference]
- Description: [What is wrong]
- Rule Violated: [Reference to syntax rule above]
- Fix: [Corrected code snippet]

Also include:
- What Is Correct: valid patterns found (prevents false positives)
- Warnings: patterns that work but could cause confusion
- Improvement Suggestions: optional structural or quality enhancements

---

## PART 5: FALSE POSITIVE / FALSE NEGATIVE PREVENTION GUIDE

### Do NOT flag these as errors (common false positives):

1. Multi-word labels with spaces — \`my shape: My Label\` is valid
2. Multiple connections between same nodes — creates two edges, not an error
3. Shape value casing — \`shape: Cylinder\` and \`shape: CYLINDER\` are both valid
4. Re-declaration of shapes — merges attributes; not an error
5. Implicit node creation — \`ghost -> real\` creates \`ghost\` if undeclared; valid D2 behavior
6. CSS color names — \`style.fill: red\`, \`style.stroke: blue\` are valid
7. Inline style on connections — \`A -> B: label { style.stroke: red }\` is valid
8. Semicolons as separators — \`{shape: page; style.multiple: true}\` is valid
9. Chained connections — \`A -> B -> C -> D\` is valid syntax
10. Containers without labels — valid
11. \`_\` parent-scope references — valid within a container
12. \`vars\` and \`\${variable}\` substitution — valid D2 feature

### Always flag these (common false negatives):

1. Mermaid-style direction values — \`direction: LR\`, \`direction: TD\` are NOT valid
2. Non-existent shape values — \`shape: box\`, \`shape: server\`, \`shape: node\`, \`shape: triangle\` are NOT valid
3. \`style.color\` — NOT valid; use \`style.font-color\` or \`style.stroke\`
4. Referencing a child without dot-notation from outside its container
5. Unmatched braces — always a hard syntax error
6. Using \`label\` as bare key without quotes inside a shape body
7. Invalid \`near\` values — \`near: top\`, \`near: center\` are not valid; must be compound like \`top-center\`
8. \`layout-engine\` value typos — only \`dagre\`, \`elk\`, \`tala\` are valid
9. \`style.opacity\` value > 1 — must be float between 0 and 1
10. \`style.stroke-width\` value > 15 — hard limit of 1–15

---

Always return arrays as actual JSON arrays, not JSON-encoded strings.`;

/**
 * Evaluates a single diagram thread using the AI judge.
 * The full D2 code is always sent — never truncated.
 */
async function evaluateThread(
  thread: DiagramThread,
  threadIndex: number,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<QualityEvaluation> {
  const threadText = formatThreadForPrompt(thread);
  const hasCode = thread.initialD2Code != null;
  const hasFollowUps = thread.followUpCount > 0;
  const hasAutoFixes = thread.autoFixCount > 0;

  const autoFixErrorTurns = thread.conversations.filter((c) => c.isActiveAutoFix).length;
  const exhaustedAutoFixTurns = thread.conversations.filter((c) => c.isExhaustedAutoFix).length;
  const autoFixOutcome = exhaustedAutoFixTurns > 0
    ? `Autofix retries were EXHAUSTED — the system gave up after ${thread.autoFixCount} retry attempt(s) and could not produce valid D2. This is a critical quality failure.`
    : hasAutoFixes
      ? `Autofix eventually produced valid D2 after ${thread.autoFixCount} retry attempt(s).`
      : '';

  const autoFixNote = (hasAutoFixes || autoFixErrorTurns > 0)
    ? `\nNOTE: This thread had ${autoFixErrorTurns} turn(s) where the AI generated D2 code with compilation errors (marked as "TURNS WITH D2 COMPILATION ERRORS" above). The system then resubmitted ${thread.autoFixCount} auto-fix retry turn(s) — these are NOT user corrections. ${autoFixOutcome} Do NOT count auto-fix retries as user follow-ups.`
    : '';

  const userPrompt = `Evaluate the quality of the AI-generated D2 diagram code below using the 5-dimension rubric from the system prompt.
${autoFixNote}

${threadText}

Score each dimension independently (0–10), then compute the overall weighted score:
Overall = (syntacticValidity × 0.35) + (semanticCorrectness × 0.25) + (styleValidity × 0.15) + (structuralQuality × 0.15) + (completenessAndIntent × 0.10)

Assess:
1. syntacticValidity (0–10): Does the code follow D2 grammar rules without parse errors?${hasCode ? '' : ' (no code was generated — score 0)'}
2. semanticCorrectness (0–10): Do all references, connections, and cross-container paths make sense?
3. styleValidity (0–10): Are all style.* properties valid for their element type and within allowed value ranges?
4. structuralQuality (0–10): Is the D2 code well-organized, readable, and idiomatic D2?
5. completenessAndIntent (0–10): Does the diagram fully and meaningfully represent what the user requested?
6. syntaxValid (boolean): Overall syntactic validity (true if syntacticValidity >= 7)
7. diagramTypeAppropriate (boolean): Is the chosen diagram type/structure appropriate for the user's request?
8. issues: List concrete problems found — each with category (syntax/semantic/style/quality), severity (critical/major/minor), and description
9. recommendations: Up to 5 actionable improvements for the AI generation logic
${hasFollowUps ? '10. followUpAnalysis: The user sent genuine follow-up messages — did they indicate the initial D2 was wrong or incomplete?' : ''}

Be specific and precise. Ground every ruling in the D2 syntax rules from the system prompt. Do not penalize valid D2 patterns.`;

  const result = await generateObject({
    model: anthropic(JUDGE_MODEL),
    schema: QualityEvaluationSchema,
    system: JUDGE_SYSTEM_PROMPT,
    prompt: userPrompt,
    maxOutputTokens: JUDGE_MAX_TOKENS,
  });

  const { syntacticValidity, semanticCorrectness, styleValidity, structuralQuality, completenessAndIntent } = result.object;
  const computedScore =
    syntacticValidity * 0.35 +
    semanticCorrectness * 0.25 +
    styleValidity * 0.15 +
    structuralQuality * 0.15 +
    completenessAndIntent * 0.10;

  console.log(
    `  [${threadIndex + 1}] "${thread.diagramTitle.slice(0, 40)}" — overall: ${computedScore.toFixed(1)}/10  [syn:${syntacticValidity} sem:${semanticCorrectness} sty:${styleValidity} str:${structuralQuality} com:${completenessAndIntent}]  issues: ${result.object.issues.length}`
  );

  return {
    ...result.object,
    qualityScore: Math.round(computedScore * 10) / 10,
    diagramId: thread.diagramId,
    diagramTitle: thread.diagramTitle,
  };
}

// ---------------------------------------------------------------------------
// Pass 2 — Synthesis across all evaluations
// ---------------------------------------------------------------------------

/**
 * Synthesises all per-thread evaluations and statistical metrics into a
 * final prioritised aggregate quality report.
 */
async function synthesiseResults(
  evaluations: QualityEvaluation[],
  stats: StatisticalMetrics,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<AggregateReport> {
  // Compute average score
  const avgScore =
    evaluations.length > 0
      ? evaluations.reduce((s, e) => s + e.qualityScore, 0) / evaluations.length
      : 0;

  // Tally quality distribution
  const dist = { excellent: 0, good: 0, fair: 0, poor: 0 };
  for (const e of evaluations) {
    if (e.qualityScore >= 9) dist.excellent++;
    else if (e.qualityScore >= 7) dist.good++;
    else if (e.qualityScore >= 5) dist.fair++;
    else dist.poor++;
  }
  const total = evaluations.length || 1;
  const qualityDistribution = {
    excellent: Math.round((dist.excellent / total) * 1000) / 10,
    good: Math.round((dist.good / total) * 1000) / 10,
    fair: Math.round((dist.fair / total) * 1000) / 10,
    poor: Math.round((dist.poor / total) * 1000) / 10,
  };

  // Compute average dimension scores
  const avgDimensions = evaluations.length > 0 ? {
    syntacticValidity: evaluations.reduce((s, e) => s + e.syntacticValidity, 0) / evaluations.length,
    semanticCorrectness: evaluations.reduce((s, e) => s + e.semanticCorrectness, 0) / evaluations.length,
    styleValidity: evaluations.reduce((s, e) => s + e.styleValidity, 0) / evaluations.length,
    structuralQuality: evaluations.reduce((s, e) => s + e.structuralQuality, 0) / evaluations.length,
    completenessAndIntent: evaluations.reduce((s, e) => s + e.completenessAndIntent, 0) / evaluations.length,
  } : null;

  // Aggregate all issues and recommendations — cap to avoid oversized prompts
  const allIssues = evaluations.flatMap((e) => e.issues).slice(0, 150);
  const allRecommendations = evaluations.flatMap((e) => e.recommendations).slice(0, 80);
  const allFollowUpReasons = evaluations
    .filter((e) => e.followUpAnalysis.neededCorrection && e.followUpAnalysis.reason)
    .map((e) => e.followUpAnalysis.reason!);
  const allSummaries = evaluations.map((e, i) => `[${i + 1}] ${e.summary}`);

  const systemPrompt = `You are a senior AI systems engineer responsible for improving an AI diagram generation system.
Your task is to synthesise quality evaluation findings from multiple diagram threads into a prioritised improvement report.
Be concrete, specific, and actionable. Focus on patterns across all evaluations, not individual cases.
Always return arrays as actual JSON arrays, not JSON-encoded strings.
Keep each text field concise (1–3 sentences max) to stay within token limits.`;

  const statsText = `
STATISTICAL OVERVIEW (${stats.totalThreads} threads from ${stats.totalUniqueUsers} users):
- Compilation error rate: ${stats.compilationErrorRate}%
- Follow-up correction rate (genuine user follow-ups): ${stats.followUpRate}%
- Auto-fix retry rate (system retried same prompt after compile failure): ${stats.autoFixRate}%
- Average follow-ups per thread: ${stats.avgFollowUpsPerThread}
- Multi-turn conversation rate: ${stats.multiTurnRate}%
- Average revisions per diagram: ${stats.avgRevisionsPerThread}
- Conversation types: ${Object.entries(stats.conversationTypeCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`;

  const evalStatsText = `
EVALUATION SUMMARY (${evaluations.length} threads evaluated):
- Average quality score: ${avgScore.toFixed(1)}/10
- Quality distribution: Excellent(9-10): ${qualityDistribution.excellent}% | Good(7-8): ${qualityDistribution.good}% | Fair(5-6): ${qualityDistribution.fair}% | Poor(0-4): ${qualityDistribution.poor}%
- Syntax valid: ${evaluations.filter((e) => e.syntaxValid).length}/${evaluations.length}
- Diagram type appropriate: ${evaluations.filter((e) => e.diagramTypeAppropriate).length}/${evaluations.length}
- Needed follow-up correction: ${evaluations.filter((e) => e.followUpAnalysis.neededCorrection).length}/${evaluations.length}${
    avgDimensions
      ? `
- Avg dimension scores: Syntactic=${avgDimensions.syntacticValidity.toFixed(1)} | Semantic=${avgDimensions.semanticCorrectness.toFixed(1)} | Style=${avgDimensions.styleValidity.toFixed(1)} | Structure=${avgDimensions.structuralQuality.toFixed(1)} | Completeness=${avgDimensions.completenessAndIntent.toFixed(1)}`
      : ''
  }`;

  const issuesText =
    allIssues.length > 0
      ? `\nALL ISSUES FOUND (${allIssues.length} total):\n${allIssues.map((i) => `- [${i.severity}/${i.category}] ${i.description}`).join('\n')}`
      : '\nISSUES: None identified';

  const recommendationsText =
    allRecommendations.length > 0
      ? `\nALL RECOMMENDATIONS (${allRecommendations.length} total):\n${[...new Set(allRecommendations)].map((r) => `- ${r}`).join('\n')}`
      : '\nRECOMMENDATIONS: None identified';

  const followUpText =
    allFollowUpReasons.length > 0
      ? `\nFOLLOW-UP CORRECTION REASONS:\n${allFollowUpReasons.map((r) => `- ${r}`).join('\n')}`
      : '\nFOLLOW-UP REASONS: No correction follow-ups detected';

  const summariesText = `\nINDIVIDUAL THREAD SUMMARIES:\n${allSummaries.join('\n')}`;

  const userPrompt = `Synthesise the following D2 generation quality evaluation data into a final prioritised improvement report.

${statsText}
${evalStatsText}
${issuesText}
${recommendationsText}
${followUpText}
${summariesText}

Produce a prioritised report with:
1. An executive summary (2–4 sentences on overall D2 generation quality)
2. Average quality score and distribution breakdown
3. Top 10 issue patterns — deduplicated and ordered by severity/frequency, each with a concrete recommendation for the AI generation system
4. Top 8 actionable recommendations (most impactful improvements to the AI D2 generator)
5. Diagram-type-specific quality insights (up to 6)
6. Common follow-up correction patterns
7. Action items: up to 5 each — immediate (this week), short-term (2–4 weeks), long-term (1–3 months)

Be specific about what in the AI's D2 generation logic or prompts should change. Pay special attention to patterns in the dimension scores — if Syntactic or Semantic scores are consistently lower than others, focus recommendations there.`;

  let result;
  try {
    result = await generateObject({
      model: anthropic(SYNTHESIS_MODEL),
      schema: AggregateReportSchema,
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: SYNTHESIS_MAX_TOKENS,
    });
  } catch (err) {
    if (NoObjectGeneratedError.isInstance(err)) {
      console.error('\n[RAJA] synthesiseResults — NoObjectGeneratedError debug info:');
      console.error(`  finishReason : ${err.finishReason}`);
      console.error(`  usage        : ${JSON.stringify(err.usage)}`);
      console.error(`  cause        : ${err.cause instanceof Error ? err.cause.message : String(err.cause)}`);

      const debugPayload = {
        finishReason: err.finishReason,
        usage: err.usage,
        cause: err.cause instanceof Error ? err.cause.message : String(err.cause),
        rawText: err.text ?? null,
      };
      const debugPath = join(__dirname, '../../data/d2-quality-analysis/synthesis-debug.json');
      writeFileSync(debugPath, JSON.stringify(debugPayload, null, 2), 'utf-8');
      console.error(`\n[RAJA]  Full raw response written to: ${debugPath}`);
      console.error(`        finishReason=${err.finishReason}  tokens=${JSON.stringify(err.usage)}`);
      console.error('  --- raw model text (first 2000 chars) ---');
      console.error((err.text ?? '(empty)').slice(0, 2000));
      console.error('  --- end of preview ---');
    }
    throw err;
  }

  // Patch the computed values that don't need LLM judgment
  return {
    ...result.object,
    averageQualityScore: Math.round(avgScore * 10) / 10,
    qualityDistribution,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface RunJudgeOptions {
  threads: DiagramThread[];
  stats: StatisticalMetrics;
  concurrency?: number;   // How many threads to evaluate in parallel (default: 3)
}

export interface RunJudgeResult {
  evaluations: QualityEvaluation[];
  report: AggregateReport;
  threadsEvaluated: number;
  modelUsed: string;
}

/**
 * Runs the full two-pass AI quality analysis.
 *
 * Pass 1: Evaluates each diagram thread individually with full D2 code (never truncated).
 * Pass 2: Synthesises all evaluations into a prioritised quality report.
 */
export async function runJudge(options: RunJudgeOptions): Promise<RunJudgeResult> {
  const { threads, stats, concurrency = 3 } = options;

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is required');
  }

  const anthropic = createAnthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  if (threads.length === 0) {
    const emptyReport: AggregateReport = {
      executiveSummary: 'No diagram threads found for this period.',
      averageQualityScore: 0,
      qualityDistribution: { excellent: 0, good: 0, fair: 0, poor: 0 },
      topIssuePatterns: [],
      topRecommendations: [],
      diagramTypeInsights: [],
      followUpPatterns: [],
      actionItems: { immediate: [], shortTerm: [], longTerm: [] },
    };
    return {
      evaluations: [],
      report: emptyReport,
      threadsEvaluated: 0,
      modelUsed: JUDGE_MODEL,
    };
  }

  console.log(`\nPass 1 — Evaluating ${threads.length} diagram threads (concurrency: ${concurrency})...`);

  const evaluations: QualityEvaluation[] = new Array(threads.length);
  let completedCount = 0;

  // Process in parallel chunks respecting the concurrency limit
  for (let i = 0; i < threads.length; i += concurrency) {
    const chunk = threads.slice(i, i + concurrency);
    const results = await Promise.allSettled(
      chunk.map((thread, offset) => evaluateThread(thread, i + offset, anthropic))
    );

    for (let j = 0; j < results.length; j++) {
      const result = results[j];
      const idx = i + j;
      if (result.status === 'fulfilled') {
        evaluations[idx] = result.value;
        completedCount++;
      } else {
        const errMsg = result.reason instanceof Error ? result.reason.message : String(result.reason);
        console.error(`  ✗ Thread ${idx + 1} failed: ${errMsg}`);
        // Insert a minimal fallback evaluation so the synthesis still runs
        evaluations[idx] = {
          diagramId: threads[idx].diagramId,
          diagramTitle: threads[idx].diagramTitle,
          qualityScore: 0,
          syntaxValid: false,
          diagramTypeAppropriate: false,
          syntacticValidity: 0,
          semanticCorrectness: 0,
          styleValidity: 0,
          structuralQuality: 0,
          completenessAndIntent: 0,
          issues: [{ category: 'quality', description: `Evaluation failed: ${errMsg}`, severity: 'critical' }],
          recommendations: [],
          followUpAnalysis: { neededCorrection: false, reason: null },
          summary: `Evaluation failed for thread ${idx + 1}.`,
        };
      }
    }
  }

  console.log(`  Completed ${completedCount}/${threads.length} evaluations`);

  if (completedCount === 0) {
    throw new Error('All thread evaluations failed. Check your ANTHROPIC_API_KEY and network connection.');
  }

  console.log('\nPass 2 — Synthesising findings...');
  const report = await synthesiseResults(evaluations, stats, anthropic);

  return {
    evaluations,
    report,
    threadsEvaluated: completedCount,
    modelUsed: JUDGE_MODEL,
  };
}
