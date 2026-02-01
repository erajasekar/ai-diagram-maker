# Capability Issues - Deep Dive Analysis

**Generated:** 2026-01-31  
**Data Source:** 253 capability-related user prompts from conversation data

## Executive Summary

Users are asking **"Can you..."**, **"Can I..."**, **"Is it possible..."** questions across multiple categories. All 253 capability questions came from **PAID users**, indicating these are real power-user needs, not just free-tier curiosity.

### Top 5 Capability Gaps (High Priority)

1. **Layout & Orientation Control** (Other category - 20 questions)
   - Users frequently ask to make diagrams horizontal/vertical
   - Need for compact layouts that fit in PowerPoint/Word pages
   - Request for multi-page diagrams or page breaks
   
2. **Import/Upload Capabilities** (20 questions)
   - JSON/CSV data import for automatic diagram generation
   - Support for other diagram formats (Mermaid, PlantUML mentioned in keywords)
   - Ability to convert existing diagrams to D2 format

3. **Export/Download Options** (20 questions)
   - Image compression for presentations
   - PDF export for documentation
   - High-resolution PNG for publications
   - Font size optimization for printing

4. **Visual Editing & Modification** (20 questions)
   - Direct manipulation of diagram elements
   - Color coding and theme customization
   - Font size and styling controls
   - Rearranging elements to maximize space

5. **Styling & Appearance** (20 questions)
   - Custom color palettes
   - Font size/family controls
   - Arrow thickness and styling
   - Legend and label positioning

---

## Detailed Findings by Category

### 1. Layout & Orientation Control ("Other" Category)

**What users are asking:**

- "can you make it horizontal"
- "Can you alter this flow diagram to flow from top to bottom"
- "can you make it less wide"
- "Can you draw this picture to stay within a single page"
- "can you make it also a 2 pages"
- "the legend key can you put on the chart please"

**Business Impact:**
Users need diagrams for professional documents (presentations, reports, publications). The current auto-layout doesn't always fit their document constraints.

**Recommended Actions:**
- [ ] Add layout direction controls (horizontal/vertical/top-down/left-right)
- [ ] Add page size presets (A4, Letter, PowerPoint slide, etc.)
- [ ] Add manual spacing/padding controls
- [ ] Add legend positioning options
- [ ] Consider multi-page diagram support for large diagrams

---

### 2. Import/Upload Capabilities

**What users are asking:**

- "can you provide a json output of the lifecycle"
- References to CSV, JSON, XML data sources
- "Can you create one conceptual arch diagram to implement UAC for my 4 systems"
- Mentions of converting from other formats

**Keywords appearing frequently:**
- `data` (331 mentions)
- `entity` (371 mentions)
- `process` (240 mentions)
- `system` (318 mentions)

**Business Impact:**
Users have existing data structures or diagrams they want to visualize. Manual recreation is time-consuming.

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Add JSON/CSV import for entity-relationship diagrams
- [ ] Add Mermaid → D2 converter
- [ ] Add PlantUML → D2 converter
- [ ] Add "Paste JSON" quick-start option
- [ ] Create templates for common data structures (ERD, system architecture, etc.)

---

### 3. Export/Download Options

**What users are asking:**

- "can you compress the image so it can fit in a page on word"
- "can you place all the four stages side by side so that the image comes properly in landscape version"
- "Can you please optimize the image of the flow charts to minimize the amount of space it takes up"
- "can you generate the state diagram in vertical format so that it is easy to read"
- "I have attached a new image... can you generate the state diagram in vertical format"

**Business Impact:**
Users need to embed diagrams in presentations, documents, and reports. Current export doesn't meet their quality/size needs.

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Add PDF export
- [ ] **HIGH PRIORITY**: Add PNG export with resolution options (72dpi for web, 300dpi for print)
- [ ] Add image compression options
- [ ] Add "Optimize for PowerPoint" preset
- [ ] Add "Optimize for Print" preset
- [ ] Consider SVG optimization for smaller file sizes

---

### 4. Visual Editing & Modification

**What users are asking:**

- "Can you make the navigations brighter and an ability to change colors on the transitions"
- "can this be rearranged to maximize space on a page"
- "can you remove docker and the small words in grey color make it black color"
- "The vertical diagram doesn't fit in the powerpoint, can you change again to the previous version"

**Business Impact:**
Users spend multiple rounds asking AI to tweak visual properties. This consumes credits and time.

**Recommended Actions:**
- [ ] **CRITICAL**: Add visual theme picker (light/dark/high-contrast)
- [ ] Add color palette customization
- [ ] Add font size slider
- [ ] Add arrow style options (thickness, type)
- [ ] Consider a visual "Properties Panel" for selected elements
- [ ] Add "Undo" history for visual changes

---

### 5. Styling & Appearance

**What users are asking:**

- "can you please make it more compact and use thicker color coded arrows to clarify the flow"
- "can you make the font larger"
- "can you please compress the architecture with clear and colorful"
- "Can you show that in appropriate color"
- "can you make it simpler with bigger font"

**Keywords appearing:**
- `color` (implied through color-related requests)
- `font` (size requests)
- `style` (general styling)

**Business Impact:**
Default D2 styling doesn't match users' branding or readability needs.

**Recommended Actions:**
- [ ] **HIGH PRIORITY**: Add theme presets (minimal, colorful, corporate, academic)
- [ ] Add global font size control
- [ ] Add color palette presets (based on popular design systems)
- [ ] Add "Increase contrast for readability" option
- [ ] Consider allowing custom CSS styling for advanced users

---

## Additional Findings

### 6. Diagram Type Requests (18 questions)

Users asking for specific diagram types:
- "can you draw a system architecture diagram"
- "can you make me a flowchart"
- "Can you covert it to flowchart"
- "now can you do a ERD (Entity-Relationship Diagram)"

**Action**: Improve diagram type detection in prompts. Add explicit templates for common types.

### 7. Integration Requests (9 questions)

- Electrical wiring diagrams with pin-to-pin connections
- API/webhook integrations
- High-level architecture diagrams

**Action**: Create specialized templates for technical diagrams (network, electrical, API flows).

### 8. Automation Requests (9 questions)

- "can you generate sql ddl for this schema"
- "can you generate state chart diagrams"
- Batch generation requests

**Action**: Consider adding code generation from diagrams (SQL DDL from ERD, etc.).

### 9. Version Control (8 questions)

- "what if I add another diagram example, can you compare both and create the best version"
- "can you create a vertical version of this"

**Action**: Already supported via diagram versioning. Improve discoverability.

---

## User Type Analysis

**Critical Finding:** 100% of capability questions came from **PAID users**.

This means:
- ✅ These are real power-user needs, not speculative requests
- ✅ Addressing these gaps could increase retention and expansion revenue
- ⚠️ Free users may not even discover these limitations before churning

**Recommendation:**
- Prioritize these features for paid tiers first
- Consider adding "Popular Feature Requests" to free tier to drive upgrades
- Add in-app feature voting to crowdsource priority

---

## Top Keywords Analysis

The most frequently mentioned keywords reveal user domain focus:

### Business Process & Finance (Top Keywords)
- `ramp` (630) - Ramp expense management diagrams
- `invoice` (528)
- `bill` (379)
- `vendor` (267)
- `transaction` (171)
- `employee` (164)

**Insight:** Many users are diagramming business processes and financial workflows. Consider adding:
- Business process modeling templates
- Swimlane diagram support
- Finance-specific icons/shapes

### Data & System Architecture
- `entity` (371)
- `data` (331)
- `system` (318)
- `process` (240)
- `level` (174)

**Insight:** Technical users want ER diagrams, system architecture, and data flows. Improve:
- Database schema visualization
- System context diagram templates
- Multi-level architecture support

---

## Prioritized Roadmap

### 🔴 Critical (Next Sprint)

1. **Export Improvements**
   - Add PDF export
   - Add high-res PNG export (300dpi)
   - Add "Optimize for PowerPoint" option

2. **Layout Control**
   - Add horizontal/vertical orientation toggle
   - Add compact mode
   - Add page size presets

3. **Theme Picker**
   - 5-6 preset themes (Minimal, Colorful, Corporate, High Contrast, Dark)
   - Global font size control

### 🟡 High Priority (Next Quarter)

4. **Import Capabilities**
   - JSON/CSV to ERD converter
   - Mermaid → D2 converter
   - "Paste JSON" quick diagram

5. **Visual Editing Panel**
   - Color picker for elements
   - Font size/style controls
   - Arrow thickness/style options

6. **Diagram Templates**
   - Business process templates
   - System architecture templates
   - ERD templates with sample data

### 🟢 Medium Priority (Backlog)

7. **Code Generation**
   - SQL DDL from ERD
   - API spec from sequence diagram

8. **Advanced Layout**
   - Multi-page diagram support
   - Custom spacing/padding controls
   - Legend positioning

9. **Collaboration Features**
   - Shareable links (5 questions found)
   - Team workspaces

---

## Success Metrics

To measure impact of addressing these capability gaps:

1. **Reduction in iterative edit requests**
   - Track: Average chat messages per diagram
   - Target: Reduce from current average by 30%

2. **Feature adoption rate**
   - Track: % of paid users using new export/theme features
   - Target: >50% adoption within 30 days of launch

3. **Credit efficiency**
   - Track: Credits per completed diagram
   - Target: Reduce by 20% (fewer AI iterations needed)

4. **Paid user retention**
   - Track: 30-day retention of users who use new features
   - Target: +10% vs. users who don't

---

## FAQ for Product Team

**Q: Why are all capability questions from paid users?**  
A: Paid users engage more deeply and push the tool's boundaries. Free users may churn before discovering limitations.

**Q: Should we add all these features?**  
A: No. Start with export/layout controls (highest volume, clearest use case). Validate with usage data before building further.

**Q: How do these relate to the STYLE feature requests (843 mentions)?**  
A: There's overlap. STYLE keyword captures broader mentions (including in diagram content), while CAPABILITY captures direct questions about what the tool can do.

**Q: Are users asking for things D2 already supports?**  
A: Some (like vertical layout) are possible in D2 syntax. Issue is discoverability - users don't know how to ask for it. This is a **prompt engineering + UI** problem, not just a feature gap.

---

## Next Steps

1. **Validate findings**
   - Share this report with product team
   - Review top 10 capability questions from each category
   - Interview 5 paid users about their workflow

2. **Prioritize features**
   - Score each feature by: (volume × paid user impact × implementation cost)
   - Create tickets for top 3

3. **Quick wins**
   - Add export options (PDF/PNG) - can use existing browser APIs
   - Add theme picker - D2 already supports themes
   - Add layout direction hints in prompt examples

4. **Update docs**
   - Create "Can I..." FAQ page
   - Add examples for common capability questions
   - Improve prompt engineering guide

---

## Appendix: Sample Capability Questions

### Layout Control
```
- "can you make it horizontal"
- "Can you alter this flow diagram to flow from top to bottom"
- "can you make it less wide"
- "the legend key can you put on the chart please"
```

### Export/Download
```
- "can you compress the image so it can fit in a page on word"
- "Can you please optimize the image of the flow charts"
- "can you place all the four stages side by side so the image comes in landscape"
```

### Styling
```
- "can you please make it more compact and use thicker color coded arrows"
- "can you make the font larger"
- "can you please compress the architecture with clear and colorful"
```

### Import
```
- "can you provide a json output of the lifecycle"
- "Can you create diagram including API requests from documentation"
```

---

**Analysis Script:** `scripts/analyze-capability-requests-simple.py`  
**Run command:** `python3 scripts/analyze-capability-requests-simple.py data/conversation_data.csv`
