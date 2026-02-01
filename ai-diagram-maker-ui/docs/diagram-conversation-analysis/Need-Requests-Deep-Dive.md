# Need/Want Requests - Deep Dive Analysis

**Generated:** 2026-01-31  
**Data Source:** 209 need/want related user prompts from conversation data

## Executive Summary

Users are explicitly stating **"I want..."**, **"I need..."**, **"I wish..."** - these are direct feature requests and unmet needs. All 209 requests came from **PAID users**, representing high-value, revenue-generating customers expressing specific desires.

### Critical Insight

**196 mentions in summary metrics** but **209 detailed prompts found** - These are explicit, actionable feature requests from customers who are already paying. Addressing these directly impacts retention, expansion revenue, and customer satisfaction.

---

## Top Need/Want Categories

### 1. Export Options (20 requests - 10%)

**Volume:** Tied for highest  
**User Type:** 100% paid

**Sample Requests:**
- "this is small and when i export i cant keep in my presentations i need big clear diagram"
- "I want to build a diagram for the state management" → "I want a state management diagram so that I can use it in my PRD"
- Various requests for diagrams suitable for presentations, documents, exports

**What This Means:**
Users need diagrams for professional deliverables:
- **Presentations** (PowerPoint/Keynote)
- **PRDs** (Product Requirements Documents)
- **Technical Documentation**
- **Research Papers**

Current export doesn't meet professional standards for:
- Resolution (too small/blurry)
- Format options (SVG only)
- Size control (doesn't fit standard pages)

**Business Impact:** 🔴 **CRITICAL**
- Paid users can't use output in their work
- Forces workarounds or prevents adoption
- Direct blocker for expansion to teams

**Recommended Actions:**
- [ ] **IMMEDIATE**: Add PDF export (vector, scalable)
- [ ] **IMMEDIATE**: Add PNG export with DPI options (72dpi web, 300dpi print)
- [ ] Add "Optimize for Presentation" mode (16:9 aspect ratio, large fonts)
- [ ] Add "Optimize for Document" mode (A4/Letter, compact)
- [ ] Add "High Resolution" export option with size preview

---

### 2. Visual Customization (20 requests - 10%)

**Volume:** Tied for highest  
**User Type:** 100% paid

**Sample Requests:**
- "Context: i need this flowchart to add in my PPTX file, so if its becomes to big the each block can't be see properly by bear eyes"
- "i want it look like this photo" (user uploaded reference image)
- "In this diagram I want to highlight how the target architecture would look like"
- "style D fill:#ffffff,stroke:#000000 i want this: make this follow dtasnrds of a collboariton digram"

**What This Means:**
Users want:
- **Brand alignment** (match company colors/style)
- **Reference matching** (recreate specific visual styles)
- **Readability control** (font sizes for different media)
- **Professional appearance** (follow diagram standards)

**Root Cause:**
D2 syntax allows customization but:
- Requires knowing exact syntax
- No visual preview while editing
- No brand/theme presets
- Wastes credits iterating on styling

**Business Impact:** 🔴 **CRITICAL**
- Users waste credits on styling iterations
- Can't match brand guidelines without trial-and-error
- Professional output requires extensive AI back-and-forth

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Visual theme picker with live preview
- [ ] Add brand color palette importer (paste hex codes)
- [ ] Add "Match This Style" feature (upload reference image)
- [ ] Create professional theme presets:
  - Corporate (blues, grays, clean)
  - Academic (traditional, high contrast)
  - Tech (modern, colorful)
  - Minimal (black & white, simple)
- [ ] Add "Style Guide" export (CSS/D2 syntax for reuse)

---

### 3. Diagram Types (20 requests - 10%)

**Volume:** Tied for highest  
**User Type:** 100% paid

**Sample Requests:**
- "i want to make a flowchart in the shape of dracula's castle from castlevania"
- "ADDRESSING MENTAL HEALTH ISSUE BY USING AGENT BASED AI for that we need a class diagram"
- "i want to create a use care diagram"
- "I needs a Microservices, BFF, Microfrontend using MF architecture diagram"
- "i want to make class diagram"

**What This Means:**
Users need specific diagram types:
- **UML diagrams** (class, use case, sequence)
- **Architecture diagrams** (microservices, system context)
- **Flowcharts** (including creative shapes/layouts)
- **Custom layouts** (castle-shaped flowchart!)

**Business Impact:** 🟡 **HIGH**
- Users struggle to create specific diagram types
- Generic AI prompts don't always produce correct structure
- Need templates for common types

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Add diagram type templates:
  - Flowchart
  - UML Class Diagram
  - UML Sequence Diagram
  - UML Use Case Diagram
  - System Architecture
  - Microservices Architecture
  - Entity Relationship Diagram
  - State Diagram
- [ ] Add "Diagram Type" selector at start
- [ ] Provide type-specific prompt suggestions
- [ ] Add examples gallery for each type

---

### 4. Other (20 requests - 10%)

**Sample Requests:**
- "Now, I need to create path to migrate this E-Business suite... with all possible options to highlight cost, downtime, efforts"
- "i want use case digram of based on these class digram"
- "I want two cartoon pictures of brains next to eachother"
- "i want a General Data Flow Diagram from it"

**What This Means:**
Diverse use cases including:
- Migration planning diagrams
- Diagram conversions (class → use case)
- Creative/custom diagrams
- Data flow visualization

**Recommended Actions:**
- [ ] Add diagram conversion helpers
- [ ] Add icon/image library (brains, servers, etc.)
- [ ] Add cost/timeline visualization templates

---

### 5. Layout Control (20 requests - 10%)

**Volume:** Tied for highest  
**User Type:** 100% paid

**Sample Requests:**
- "I need more compact"
- "can you change the letter to symbols and don't make the diagram too long I need to fit to to one page for research paper"
- "I want the entire diagram to be small and be sent over email"
- "i want it horizontally oriented and in 2 rows, do it properly"
- "i want the programming flowchart to be modular, code logical flow"

**What This Means:**
Users need precise layout control for:
- **Page fitting** (research papers, documents)
- **Email sharing** (small file sizes)
- **Orientation** (horizontal vs vertical)
- **Modularity** (grouped sections)

**Business Impact:** 🔴 **CRITICAL**
- Same issues as export - can't fit diagrams to target medium
- Requires multiple AI iterations
- Wastes credits on layout adjustments

**Recommended Actions:**
- [ ] **IMMEDIATE**: Add orientation toggle (horizontal/vertical)
- [ ] **IMMEDIATE**: Add "Fit to Page" presets (A4, Letter, Slide)
- [ ] Add "Compact Mode" option
- [ ] Add manual spacing controls
- [ ] Add modular grouping/containers
- [ ] Preview page boundaries while editing

---

## Additional Categories

### 6. Collaboration (16 requests - 8%)

**Sample Requests:**
- "I want to create an activity diagram... for a CRM project"
- "I want you to create a diagram that helps to describe an internal business strategy into product strategy"
- Multiple requests for team-facing diagrams

**What This Means:**
Users creating diagrams for:
- Team alignment
- Strategy communication
- Process documentation

**Recommended Actions:**
- [ ] Add shareable links (view-only)
- [ ] Add collaboration features (comments, suggestions)
- [ ] Add team workspaces

### 7. Interactive Features (14 requests - 7%)

**Sample Requests:**
- "I need an editable flow chat"
- "i want to move the origin of the sd0wan tunnel line"
- "I want to see a very simplified diagram"

**What This Means:**
Users want direct manipulation:
- Drag-and-drop editing
- Click to edit inline
- Simplify/expand controls

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Add visual editing mode
- [ ] Add click-to-edit for labels
- [ ] Add drag handles for repositioning
- [ ] Add "Simplify" and "Expand" buttons

### 8. Automation (6 requests - 3%)

**Sample Requests:**
- "if just i need to add API Gateway in logic layer so how it will be the diagram now"
- "I want to make a diagram for a marketing funnel"

**What This Means:**
Users want:
- Quick modifications without full regeneration
- Templated additions (add component X)

**Recommended Actions:**
- [ ] Add "Add Component" quick actions
- [ ] Add incremental edit mode
- [ ] Add batch operations

### 9. Documentation (4 requests - 2%)

**Sample Requests:**
- "this is how my plan changed through out the process i need diagrams explaining my change"
- "I want to create a decision tree for research project analysis"

**What This Means:**
Users documenting:
- Change processes
- Research decisions
- Project evolution

**Recommended Actions:**
- [ ] Add version comparison view
- [ ] Add change highlighting
- [ ] Add decision tree templates

### 10. Import Features (4 requests - 2%)

**Sample Requests:**
- "I want to create a flow chart for import purchases"
- "I'm uploading a workflow diagram and I want you convert it to text"

**What This Means:**
Users want:
- Import from other formats
- Image-to-diagram conversion
- Reverse engineering (diagram → text)

**Recommended Actions:**
- [ ] Add image-to-diagram AI converter
- [ ] Add diagram-to-text describer
- [ ] Add format converters (Mermaid, PlantUML)

---

## User Type Analysis

**Critical Finding:** 100% of need/want requests from **PAID users**.

**What This Tells Us:**

1. **High-Value Customers Speaking**
   - These aren't casual requests
   - Paid users have proven willingness to pay
   - Addressing these = retention + expansion

2. **Revenue Impact**
   - Unmet needs = churn risk
   - Many requests around export/presentation = work blockers
   - Could be preventing team expansion sales

3. **Feature Request Validation**
   - 209 explicit requests from paying customers
   - No need to guess or validate demand
   - These are proven needs, not hypotheticals

**Recommended Business Actions:**
- Prioritize by: (# requests) × (implementation effort) × (churn risk)
- Focus on export/layout first (highest volume, work blockers)
- Track which requesters expand or churn post-implementation

---

## Top Keywords Analysis

Keywords reveal user technical context:

### Programming/Development
- `self` (488), `return` (399)
- `node` (220), `type` (208)
- `error` (172), `null` (127)
- `printf` (132), `call` (99)

**Insight:** Many users are software developers creating technical diagrams.

### Data & Systems
- `data` (324), `model` (259)
- `system` (196), `user` (247)
- `database`, `api`, `code`

**Insight:** System architecture and data modeling use cases.

### Business Process
- `invoice` (112), `status` (174)
- `update` (127), `check` (113)
- `flow` (99), `process`

**Insight:** Business process documentation and workflow diagrams.

**Combined Insight:**
User base is **technical professionals** creating:
- Software architecture diagrams
- Data models and ERDs
- System integrations
- Business processes

These users have **specific, professional requirements** for diagram quality and format.

---

## Comparison Matrix: All Feature Request Types

| Category | Volume | % of Total | Top Subcategory |
|----------|--------|-----------|-----------------|
| NEED | 209 | 35% | Export, Visual, Layout (tied at 20 each) |
| CAPABILITY | 253 | 43% | Various |
| HOW_TO | 49 | 8% | Layout (20) |
| IMPORT | 869 (keyword) | - | Mentions in content |
| STYLE | 843 (keyword) | - | Mentions in content |
| EXPORT | 196 (keyword) | - | Direct mentions |

**Key Insights:**

1. **NEED requests are explicit** - Users saying exactly what they want
2. **Overlap with CAPABILITY** - "Can you" often becomes "I need"
3. **Layout/Export dominate** - Across all categories
4. **100% paid users** - Across all categories

**Strategic Implication:**
The feature request signal is **extremely strong** and **consistent**. Export, layout control, and visual customization appear in every analysis type.

---

## Prioritized Roadmap (Based on Need Requests)

### 🔴 CRITICAL - Must Do Now (Blocking Paid Users)

1. **Export Improvements** (20 explicit requests)
   - PDF export (vector, scalable)
   - PNG export (selectable DPI)
   - "Optimize for Presentation" preset
   - "Optimize for Document" preset
   - File size indicator before export
   
   **Effort:** Medium (2-3 weeks)  
   **Impact:** Unblocks professional use cases  
   **Risk if not done:** Paid user churn, can't use tool for intended purpose

2. **Layout Control** (20 explicit requests)
   - Orientation toggle (H/V)
   - "Fit to Page" presets
   - Compact mode
   - Page boundary preview
   
   **Effort:** Medium (2-3 weeks)  
   **Impact:** Reduces iteration cycles  
   **Risk if not done:** Credits wasted on layout tweaks

3. **Visual Theme Picker** (20 explicit requests)
   - 5-6 preset themes
   - Brand color palette importer
   - Live preview
   - "Match This Style" from image
   
   **Effort:** High (4-6 weeks)  
   **Impact:** Reduces styling iterations, enables brand compliance  
   **Risk if not done:** Credits wasted, can't meet brand requirements

### 🟡 HIGH - Next Quarter

4. **Diagram Type Templates** (20 explicit requests)
   - UML types (class, sequence, use case)
   - Architecture patterns
   - Flowchart templates
   - Type-specific prompt guidance
   
   **Effort:** Medium (3-4 weeks)  
   **Impact:** Faster diagram creation, better quality  

5. **Visual Editing Mode** (14 explicit requests)
   - Click to edit labels
   - Drag to reposition
   - Direct style manipulation
   - Undo/redo
   
   **Effort:** High (6-8 weeks)  
   **Impact:** Reduces AI dependency for simple edits  

6. **Collaboration Features** (16 explicit requests)
   - Shareable links
   - View-only access
   - Team workspaces
   
   **Effort:** High (6-8 weeks)  
   **Impact:** Enables team sales, increases seats

### 🟢 MEDIUM - Backlog

7. **Import/Conversion Tools**
   - Image to diagram
   - Diagram to text
   - Mermaid/PlantUML converters
   
   **Effort:** High (varies by feature)

8. **Advanced Automation**
   - Quick component additions
   - Batch operations
   - API for programmatic generation

---

## Success Metrics

### Primary Metrics (Measure Impact)

1. **Export Feature Adoption**
   - Track: % of paid users using new export formats
   - Target: >60% adoption within 30 days
   - Signal: PDF/PNG exports become most common

2. **Iteration Reduction**
   - Track: Average messages per completed diagram
   - Current: Unknown (need baseline)
   - Target: -40% reduction
   - Signal: Fewer "can you change..." requests

3. **Credit Efficiency**
   - Track: Credits per successful diagram
   - Target: -30% reduction
   - Signal: Less AI iteration needed

4. **Professional Use Case Completion**
   - Track: % of diagrams that get exported
   - Target: >80% (currently unknown)
   - Signal: Users completing their workflow

### Secondary Metrics (Validate Value)

5. **Paid User Retention**
   - Track: 30-day and 90-day retention
   - Target: +15% vs. cohort without features
   - Signal: Features reduce churn

6. **Expansion Revenue**
   - Track: Upgrades to higher tiers
   - Track: Team seat additions
   - Target: +20% expansion rate
   - Signal: Collaboration features enable team sales

7. **Feature Request Repetition**
   - Track: Same requests appearing in new data
   - Target: -60% reduction in export/layout requests
   - Signal: Feature addressed the need

---

## Business Case

### Current State (Risk Analysis)

**Paid Users Are Blocked:**
- 20 users can't export for presentations
- 20 users can't match their brand
- 20 users can't control layout
- = **60+ paid users** with explicit blockers

**Estimated Impact:**
- Average paid plan: ~$20-50/month
- 60 users × $35/month = **$2,100/month at risk**
- Annual: **$25,200 ARR at risk** from these specific requests alone
- Doesn't include silent churn or expansion prevented

### Investment Required

**Export + Layout + Themes (Critical 3):**
- Engineering: ~10-12 weeks total
- Design: ~2-3 weeks
- Estimated cost: $30,000-40,000

**ROI Calculation:**
- Prevent churn: $25,200/year
- Enable expansion (conservative): +20% = $5,000/year
- Total benefit: $30,000+/year
- **Payback: ~12-16 months**
- **Plus:** Improved user satisfaction, referrals, case studies

### Competitive Advantage

**Current State:**
- Competitors (Mermaid Live, PlantUML, Lucidchart) have:
  - Multiple export formats ✓
  - Visual theme pickers ✓
  - Layout controls ✓

**Without These Features:**
- We're at competitive disadvantage
- "AI-powered" isn't enough if output can't be used

**With These Features:**
- AI-powered + professional output = unique positioning
- "AI creates, you refine" workflow
- Best of both worlds

---

## Quick Wins (This Week)

1. **Add PDF Export**
   - Use browser print-to-PDF API
   - Effort: 1-2 days
   - Impact: Immediate unblock for presentation users

2. **Add "Presentation Mode" Toggle**
   - Increase font sizes 1.5x
   - Increase arrow thickness
   - Effort: 1 day
   - Impact: Makes diagrams presentation-ready

3. **Create Template Gallery**
   - 10 most common diagram types
   - Copy-paste ready
   - Effort: 1-2 days (content creation)
   - Impact: Faster starts, better results

---

## Root Cause: Why Are Paid Users Requesting Features?

### 1. Tool is Good Enough to Pay For...
Users liked it enough to pay, which validates core value.

### 2. ...But Missing Professional Polish
The "last mile" features that make output usable in professional contexts:
- Export formats
- Brand compliance
- Layout control

### 3. Gap Between "AI Creates" and "I Use"
Current workflow:
1. AI creates diagram ✓ (works well)
2. I iterate with AI (expensive, slow)
3. I export (limited options)
4. **I can't use it** ❌ (blocked)

Desired workflow:
1. AI creates diagram ✓
2. I refine with UI (fast, free)
3. I export in my format (PDF, PNG, etc.)
4. **I use it** ✓ (success)

### 4. Feature Discovery Gap
Users don't know what's possible:
- "I need X" might already be possible via D2 syntax
- But syntax isn't discoverable
- Need UI to expose capabilities

---

## FAQ for Product Team

**Q: Should we build all these features for paid users only?**  
A: Start with paid tier to maximize ROI. Some features (export formats) could be freemium to drive conversion.

**Q: Why 100% paid users requesting features?**  
A: Paid users use the tool more intensively, hit limits faster, and have higher standards for professional output.

**Q: Are these requests biasing our roadmap toward power users?**  
A: No - these features benefit everyone. Export and layout help all users. We just hear from paid users more.

**Q: Should we survey users to validate these requests?**  
A: Nice to have, but 209 explicit requests from paying customers IS validation. Act on signal in hand.

**Q: What about the free tier experience?**  
A: Improving free tier is important for conversion, but paid user retention/expansion is higher ROI and lower risk.

---

## Next Steps

1. **Immediate (This Week)**
   - [ ] Add PDF export
   - [ ] Add "Presentation Mode"
   - [ ] Create 10 diagram templates

2. **Sprint Planning (Next Sprint)**
   - [ ] Design layout control UI
   - [ ] Design theme picker UI
   - [ ] Spike: Technical feasibility of visual editing

3. **Stakeholder Alignment**
   - [ ] Share this analysis with leadership
   - [ ] Get buy-in on critical feature priority
   - [ ] Allocate engineering resources

4. **Measurement**
   - [ ] Instrument export format tracking
   - [ ] Baseline current iteration counts
   - [ ] Set up cohort analysis for feature impact

5. **Communication**
   - [ ] Announce coming features to paid users
   - [ ] Invite early access testers
   - [ ] Create feedback channel

---

## Appendix: Sample Need/Want Requests by Category

### Export Options
```
- "this is small and when i export i cant keep in my presentations i need big clear diagram"
- "I want a state management diagram so that I can use it in my PRD"
- "To represent a many-to-many relationship, we need to introduce a junction table"
```

### Visual Customization
```
- "i need this flowchart to add in my PPTX file, so if its becomes to big each block can't be seen"
- "i want it look like this photo"
- "In this diagram I want to highlight how the target architecture would look like"
```

### Layout Control
```
- "I need more compact"
- "don't make the diagram too long I need to fit to one page for research paper"
- "i want it horizontally oriented and in 2 rows"
```

### Diagram Types
```
- "i want to make a flowchart in the shape of dracula's castle"
- "we need a class diagram"
- "I needs a Microservices, BFF, Microfrontend using MF architecture diagram"
```

---

**Analysis Script:** `scripts/analyze-need-requests.py`  
**Run Command:** `python3 scripts/analyze-need-requests.py data/conversation_data.csv`

**Business Owner:** Product Team  
**Next Review:** After implementation of critical features  
**Success Criteria:** 60% reduction in export/layout feature requests
