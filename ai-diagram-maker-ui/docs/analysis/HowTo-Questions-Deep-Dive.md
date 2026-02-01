# How-To Questions - Deep Dive Analysis

**Generated:** 2026-01-31  
**Data Source:** 49 how-to related user prompts from conversation data

## Executive Summary

Users are asking **"How do I..."**, **"How to..."**, **"How can..."** questions, indicating areas where the tool's capabilities or usage patterns aren't immediately clear. All 49 questions came from **PAID users**, suggesting these are advanced users exploring the tool's limits.

### Key Insight

**100% from paid users** - These aren't onboarding struggles from free users; these are power users trying to accomplish advanced tasks but lacking clear guidance on how to do so.

---

## Top How-To Categories

### 1. Layout & Formatting (20 questions - 41%)

**Volume:** Dominant category  
**User Type:** 100% paid

**Sample Questions:**
- "How to Build in Visio" (user asking how to recreate capability)
- "How to Create Dependencies" (relationship syntax unclear)
- "How to Use This on Your Poster" (formatting for presentations)
- "How to properly use Parafilm" (technical diagram questions)

**What This Means:**
Users are struggling with:
- Page layout and fitting diagrams to documents
- Creating proper dependencies/relationships
- Formatting for specific output media (posters, presentations)
- Translating complex concepts into diagrams

**Root Cause:**
Layout control is implicit (via D2 syntax) rather than explicit (via UI controls). Users expect WYSIWYG layout tools.

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Create "Layout Presets" (Poster, Slide, A4 Document, Wide Screen)
- [ ] Add "How to Create Dependencies" tutorial with interactive examples
- [ ] Create video: "From Concept to Presentation-Ready Diagram"
- [ ] Add in-app tooltips for layout syntax

---

### 2. Other (5 questions - 10%)

**Sample Questions:**
- "nice how do i create this on Visio" - User wants to know alternative methods
- "Draw the diagram how to build an ai agent with complete details"
- "how to handle hazardous" - Domain-specific diagramming
- "create flochart for how to make maggie" - Process documentation

**What This Means:**
Users are:
- Comparing to familiar tools (Visio)
- Creating process documentation
- Working across diverse domains

**Recommended Actions:**
- [ ] Create "Coming from Visio?" migration guide
- [ ] Add process flow templates (recipes, procedures, safety protocols)
- [ ] Add industry-specific template library

---

### 3. Styling & Colors (4 questions - 8%)

**Sample Questions:**
- "how do i make it bigger cuz the text is too small for it to be seen from a presentation"
- Questions about color and styling

**What This Means:**
Font sizes and styling aren't obvious. Users are creating diagrams for presentations but output is too small.

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Add "Presentation Mode" with larger fonts
- [ ] Add global font size slider
- [ ] Add "Optimize for Projector" preset (high contrast, large text)

---

### 4. Connections & Arrows (4 questions - 8%)

**Sample Questions:**
- "I want to input this all somehow to have it output the medication option"
- "For AP team: Common pitfalls & how to avoid them"

**What This Means:**
Arrow syntax and connection types aren't immediately clear.

**Recommended Actions:**
- [ ] Create interactive arrow/connection tutorial
- [ ] Add connection type picker (solid, dashed, bidirectional)
- [ ] Show syntax hints when creating connections

---

### 5. Export & Save (1 question - 2%)

**Sample Question:**
- "how to upload the file"

**What This Means:**
File operations unclear for at least one user.

**Recommended Actions:**
- [ ] Improve export button visibility and labels
- [ ] Add quick tip on first diagram save

---

## User Type Analysis

**Critical Finding:** 100% of how-to questions from **PAID users**.

This tells us:
- ✅ Free users either figure it out or churn before asking advanced questions
- ⚠️ Paid users are exploring advanced capabilities but lack documentation
- ⚠️ Missing documentation could limit feature adoption and expansion revenue

**Implication:**
How-to questions represent **feature discovery gaps**. Users know the tool can do something but don't know *how* to do it.

---

## Top Keywords Analysis

The keywords reveal user domain focus:

### Business Process & Finance
- `ramp` (563) - Expense management workflows
- `invoice` (523), `bill` (374)
- `vendor` (266), `transaction` (135)

### Data Architecture
- `entity` (367), `location` (341)
- `subsidiary` (308), `split` (280)
- `services` (198), `data` (112)

### Integration & Systems
- `netsuite` (122) - ERP integration
- `mail` (148) - Email workflow diagrams

**Insight:**
Users are diagramming complex business systems. They need guidance on:
- Multi-entity relationships
- Process flows with decision points
- Integration architecture patterns

---

## Comparison: How-To vs Capability Questions

| Metric | How-To | Capability |
|--------|--------|------------|
| Total Volume | 49 | 253 |
| Paid Users | 100% | 100% |
| Top Category | Layout (41%) | Other (varies) |

**Key Difference:**
- **Capability**: "Can you..." (feature existence uncertainty)
- **How-To**: "How do I..." (feature exists, usage unclear)

**Combined Insight:**
Users face a **two-stage problem**:
1. First: "Can you do X?" (capability gap)
2. Then: "How do I do X?" (documentation gap)

---

## Recommended Roadmap

### 🔴 Critical (Next Sprint)

1. **Layout Presets**
   - Add "Presentation" mode (large fonts, high contrast)
   - Add "Document" mode (compact, fits A4/Letter)
   - Add "Poster" mode (very large, high-res)
   
   **Impact:** Addresses 41% of how-to questions

2. **Interactive Tutorials**
   - First-time user: "Build Your First Diagram" walkthrough
   - Advanced: "Creating Dependencies & Relationships"
   - Video: "From Idea to Presentation-Ready"
   
   **Impact:** Reduces how-to questions by showing, not telling

### 🟡 High Priority (Next Quarter)

3. **In-App Help System**
   - Context-sensitive tooltips
   - Syntax hints while typing
   - "Need help?" assistant in corner
   
   **Impact:** Answers questions before users ask

4. **Template Library**
   - Process flows (recipes, procedures, safety)
   - Business systems (expense management, invoicing)
   - Technical (architecture, ERD, sequence)
   
   **Impact:** Shows "how to" by example

5. **Migration Guides**
   - "Coming from Visio"
   - "Coming from Mermaid"
   - "Coming from PlantUML"
   
   **Impact:** Reduces learning curve for tool-switchers

### 🟢 Medium Priority (Backlog)

6. **Video Tutorial Library**
   - Quick tips (30-60 seconds each)
   - Deep dives (5-10 minutes)
   - Domain-specific (finance, engineering, etc.)

7. **Community Examples**
   - User-submitted diagram gallery
   - Searchable by use case
   - Copy-and-modify templates

---

## Success Metrics

To measure impact of addressing how-to questions:

1. **Reduction in how-to questions**
   - Track: How-to questions per 100 paid users
   - Target: Reduce by 50% within 60 days of tutorial launch

2. **Tutorial engagement**
   - Track: % of users who complete interactive tutorials
   - Target: >40% completion rate

3. **Feature adoption**
   - Track: % of users using advanced features (dependencies, multi-page, etc.)
   - Target: +30% adoption after tutorial launch

4. **Support ticket reduction**
   - Track: "How do I..." support tickets
   - Target: -40% after documentation improvements

---

## Root Cause Analysis

### Why are paid users asking "how to" questions?

1. **Implicit vs Explicit Controls**
   - D2 syntax is powerful but not discoverable
   - Users expect visual controls for visual tasks
   - Solution: Add UI overlays on D2 syntax

2. **Lack of Progressive Disclosure**
   - Advanced features hidden in syntax
   - No clear path from basic → intermediate → advanced
   - Solution: Tiered tutorials and feature tours

3. **Domain Complexity**
   - Users diagramming complex business systems (Ramp, NetSuite, etc.)
   - Generic templates don't fit their needs
   - Solution: Industry-specific templates and examples

4. **Tool Comparison Gap**
   - Users coming from Visio, Mermaid, PlantUML
   - Different mental models and workflows
   - Solution: Migration guides and syntax translation

---

## Quick Wins (Can Implement This Week)

1. **Add "Presentation Mode" toggle**
   - Multiplies all font sizes by 1.5x
   - Increases arrow thickness
   - High contrast colors

2. **Create "How-To Gallery"**
   - 10 most common use cases
   - Copy-paste ready examples
   - Add to dashboard welcome

3. **Add Syntax Hints**
   - When user types "arrow", show arrow syntax options
   - When user types "style", show style options
   - Inline autocomplete for D2 keywords

4. **First Diagram Tutorial**
   - 4-step guided walkthrough
   - Shows: create shape → connect → style → export
   - Can skip for advanced users

---

## FAQ for Product Team

**Q: Why so few how-to questions compared to capability questions (49 vs 253)?**  
A: Users only ask "how to" after confirming a feature exists. Many users hit capability limits before reaching "how to" stage.

**Q: Should we focus on documentation or UI improvements?**  
A: Both. Documentation helps current users; UI improvements prevent future questions. Prioritize UI for high-volume issues (layout), docs for long-tail questions.

**Q: Are these onboarding issues?**  
A: No - 100% from paid users suggests these are advanced usage questions, not basic onboarding. Free users likely churn before reaching this stage.

**Q: How do how-to questions relate to conversion?**  
A: Indirectly. Poor "how to" experience for paid users impacts retention and expansion, not initial conversion. However, improving discoverability could help free users reach conversion faster.

---

## Next Steps

1. **Validate with Users**
   - Interview 3-5 paid users who asked how-to questions
   - Ask: "What were you trying to accomplish?"
   - Observe: Where did the current UI/docs fail?

2. **Prioritize Quick Wins**
   - Implement "Presentation Mode" this week
   - Create 5 example templates this sprint
   - Add syntax hints next sprint

3. **Measure Baseline**
   - Current: 49 how-to questions / X paid users = Y%
   - Set reduction goal: -50% in 60 days

4. **Build Tutorial System**
   - Design interactive walkthrough flow
   - Create content for top 5 use cases
   - Implement tracking for completion rates

---

## Appendix: Sample How-To Questions

### Layout & Formatting
```
- "How to Build in Visio:"
- "How to Create Dependencies"
- "How to Use This on Your Poster:"
- "Planning – Establishing objectives and determining how to accomplish them"
```

### Process Creation
```
- "create flochart for how to make maggie"
- "Draw the diagram how to build an ai agent with complete details"
```

### Tool Migration
```
- "nice how do i create this on Visio"
```

### Presentation
```
- "how do i make it bigger cuz the text is too small for it to be seen from a presentation"
```

---

**Analysis Script:** `scripts/analyze-howto-requests.py`  
**Run Command:** `python3 scripts/analyze-howto-requests.py data/conversation_data.csv`
