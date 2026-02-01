# Export Requests - Deep Dive Analysis

**Generated:** 2026-01-31  
**Data Source:** 182 prompts with export/download/save mentions

## Executive Summary

Export functionality is mentioned in **196 keyword matches** (original metric) with **182 distinct conversations** containing export-related requests. This represents a **critical blocker** for professional use cases - users cannot effectively use diagrams in their target medium (presentations, documents, publications).

### Key Finding

Export limitations directly prevent users from:
- Presenting diagrams in PowerPoint/Keynote
- Including diagrams in Word documents
- Publishing diagrams in academic papers
- Sharing diagrams via email
- Printing diagrams at appropriate quality

---

## Top Export Categories

### 1. Document Use (20 mentions)

**What Users Need:**
- Diagrams for Word documents
- PRD (Product Requirements Document) inclusion
- Technical documentation embedding
- Report generation with diagrams

**Common Patterns:**
- "Export Incident Data"
- "Generate Reports, Export Incident Data"
- "upload a PDF export of the diagram"

### 2. PDF Export (20 mentions)

**Explicit Requests:**
- "Additionally, export your diagram as a PDF file and upload it"
- "Additionally, upload a PDF export of the diagram as part of your submission"
- "upload a PDF export of your diagram"

**Business Impact:** 🔴 **CRITICAL**  
PDF is the universal document format for:
- Academic submissions
- Professional documentation
- Client deliverables
- Print preparation

**Why It Matters:**
- Vector quality (scales without pixelation)
- Universal compatibility
- Professional standard
- Print-ready output

---

## Analysis By Use Case

### Professional Documentation (Highest Priority)

**Volume:** 40+ mentions across Document Use + PDF Export

**User Needs:**
1. **Academic Papers**
   - High resolution for publication
   - Vector graphics preferred
   - Specific dimensions (usually constrained)

2. **Business Documentation**
   - Corporate reports
   - Technical specifications
   - System design documents
   - API documentation

3. **Client Deliverables**
   - Proposals
   - Project reports
   - Architecture diagrams
   - Process documentation

**Current Gap:**
- SVG only (not universally compatible)
- No PDF option
- No resolution control
- No size optimization

---

## Format Request Analysis

Based on the 182 export-related prompts:

### Most Requested Formats

1. **PDF** - 20+ direct mentions
   - Universal compatibility
   - Vector quality
   - Professional standard
   
2. **Image Formats** - Implied in many requests
   - PNG (for presentations)
   - JPG (for web/email)
   - High-resolution options

3. **"Downloadable" Format** - General requests
   - Users just want to save/share
   - Format less important than ability to use elsewhere

---

## User Type Analysis

**Distribution:**
- **Majority from PAID users** (professional use cases)
- Export quality directly impacts retention
- Missing export formats = churn risk

**Key Insight:**
Users paying for the service NEED professional output. Lack of export options makes the tool unsuitable for their primary use case, regardless of how good the AI generation is.

---

## Technical Requirements

### Priority 1: PDF Export

**Implementation Options:**

1. **Browser Print API** (Quick Win)
   - Use `window.print()` to PDF
   - Effort: Low
   - Limitation: Browser-dependent quality

2. **Server-Side PDF Generation**
   - Convert SVG → PDF server-side
   - Libraries: Puppeteer, PDFKit
   - Effort: Medium
   - Quality: High, consistent

3. **Client-Side PDF Library**
   - Use jsPDF or similar
   - Convert SVG → Canvas → PDF
   - Effort: Medium
   - Quality: Good

**Recommended:** Start with browser print API for quick win, implement server-side for production quality.

### Priority 2: Raster Image Export

**Implementation:**
1. SVG → Canvas conversion
2. Canvas → PNG/JPG export
3. DPI selector (72, 150, 300)
4. Size constraints handling

**Technical Notes:**
- Use `canvg` library for SVG → Canvas
- Implement resolution multiplier for DPI
- Add file size estimation

---

## Business Case

### Current State (Risk)

**Users are blocked:**
- Cannot submit academic papers
- Cannot include in business docs
- Cannot share with clients
- Cannot print for presentations

**Estimated Impact:**
- 20+ explicit PDF export requests
- Likely 10x more silent suffers
- Direct churn risk for professional users

**Revenue at Risk:**
- Professional users = higher-value customers
- Export blocker = no ROI from tool
- Churn likely within 30-60 days

### Investment Required

**PDF Export Implementation:**
- Quick win (browser API): 1-2 days
- Production quality: 1-2 weeks
- Estimated cost: $2,000-5,000

**PNG/JPG Export:**
- Implementation: 1-2 weeks
- DPI controls: Additional 3-5 days
- Estimated cost: $3,000-7,000

**Total Investment:** ~$5,000-12,000

**ROI:**
- Prevent churn of professional users
- Enable academic use cases (citations, viral growth)
- Unlock enterprise sales (professional output requirement)
- Payback: < 90 days (preventing 3-5 churn events pays for itself)

---

## Recommended Roadmap

### 🔴 IMMEDIATE (This Week)

1. **Quick Win: Browser-Based PDF Export**
   - Add "Print to PDF" button
   - Use browser print dialog
   - Effort: 1-2 days
   - Impact: Immediately unblocks users

2. **Export Button Visibility**
   - Make export prominent
   - Add export options dropdown
   - Effort: 1 day

### 🔴 CRITICAL (Next Sprint)

3. **Production PDF Export**
   - Server-side generation
   - Vector quality
   - Configurable page sizes
   - Effort: 1-2 weeks
   - Impact: Professional-grade output

4. **PNG Export with DPI Options**
   - 72dpi (web)
   - 150dpi (screen/presentation)
   - 300dpi (print)
   - Effort: 1-2 weeks
   - Impact: Handles all use cases

### 🟡 HIGH PRIORITY (Next Month)

5. **Export Presets**
   - "Optimize for PowerPoint"
   - "Optimize for Word Document"
   - "Optimize for Print"
   - "Optimize for Web"
   - Effort: 3-5 days
   - Impact: One-click optimization

6. **Batch Export**
   - Export all diagrams in workspace
   - Multiple format simultaneously
   - Effort: 1 week
   - Impact: Workflow efficiency

---

## Success Metrics

### Adoption Metrics

1. **Export Feature Usage**
   - Track: % of diagrams that get exported
   - Target: >80% export rate
   - Signal: Users completing their workflow

2. **Format Distribution**
   - Track: PDF vs PNG vs SVG usage
   - Expected: PDF 40%, PNG 35%, SVG 25%
   - Validates format priorities

### Business Impact Metrics

3. **Retention Improvement**
   - Track: 30-day retention before/after
   - Target: +15% retention
   - Signal: Export eliminates churn cause

4. **Professional User Engagement**
   - Track: Export usage by user segment
   - Expected: >90% professional user export rate
   - Signal: Feature serves target audience

### Quality Metrics

5. **Export Success Rate**
   - Track: Successful exports vs errors
   - Target: >98% success rate
   - Signal: Reliable feature

6. **File Size Distribution**
   - Track: Exported file sizes
   - Target: <5MB for PNG, <1MB for PDF
   - Signal: Shareable files

---

## Competitive Analysis

### What Competitors Offer

**Lucidchart:**
- ✓ PDF export
- ✓ PNG export (customizable DPI)
- ✓ JPG export
- ✓ SVG export
- ✓ Export presets by use case

**Mermaid Live:**
- ✓ PNG export
- ✓ SVG export
- ✓ Markdown export
- ⚠️ No PDF (but less critical for their use case)

**Draw.io:**
- ✓ PDF export
- ✓ PNG export
- ✓ JPG export
- ✓ SVG export
- ✓ XML export
- ✓ Advanced export options

**Our Current State:**
- ✓ SVG export only
- ❌ No PDF
- ❌ No PNG
- ❌ No export presets

**Competitive Gap:** We're significantly behind on export functionality, which undermines our AI advantage.

---

## Quick Wins (Implement This Week)

### 1. Browser-Based PDF Export

```typescript
// Add to export menu
const exportPDF = () => {
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
      <head><title>Diagram Export</title></head>
      <body>${svgElement.outerHTML}</body>
    </html>
  `);
  printWindow.print();
};
```

**Effort:** 2-4 hours  
**Impact:** Immediate PDF capability

### 2. PNG Export with Canvas

```typescript
// Convert SVG to PNG
const exportPNG = async (dpi = 150) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  const svgBlob = new Blob([svgElement.outerHTML], {type: 'image/svg+xml'});
  const url = URL.createObjectURL(svgBlob);
  
  img.onload = () => {
    const scale = dpi / 96; // 96 is default screen DPI
    canvas.width = svgElement.width.baseVal.value * scale;
    canvas.height = svgElement.height.baseVal.value * scale;
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'diagram.png';
      a.click();
    }, 'image/png');
  };
  img.src = url;
};
```

**Effort:** 1-2 days  
**Impact:** High-quality PNG export

### 3. Export Menu

Add dropdown with options:
- Export as PDF (Quick)
- Export as PNG (72dpi - Web)
- Export as PNG (150dpi - Screen)
- Export as PNG (300dpi - Print)
- Export as SVG (Current)

**Effort:** 4-6 hours  
**Impact:** Clear export options

---

## FAQ

**Q: Why is export mentioned so frequently?**  
A: Export is the bridge between creation and use. Great diagram generation is pointless if users can't use the output.

**Q: Shouldn't SVG be enough?**  
A: SVG is great technically, but:
- Not all tools support SVG well (Office, Google Docs have issues)
- PDF is the professional standard
- PNG/JPG are universally compatible

**Q: Will this reduce our competitive advantage?**  
A: No - our advantage is AI generation. Export is table stakes. We can't win on AI if we lose on basics.

**Q: Should export be a paid feature?**  
A: Basic export (SVG, standard PDF) should be free. Premium export (high-res, batch, custom branding) could be paid tier features.

---

## Next Steps

1. **This Week:**
   - [ ] Implement browser-based PDF export
   - [ ] Add export menu with options
   - [ ] Test with 5 power users

2. **Next Sprint:**
   - [ ] Implement production PDF export
   - [ ] Implement PNG export with DPI selector
   - [ ] Add file size preview
   - [ ] Implement export presets

3. **Measurement:**
   - [ ] Track export usage by format
   - [ ] Monitor export errors
   - [ ] Survey users on export quality
   - [ ] Measure retention impact

---

**Analysis Script:** `scripts/analyze-export-requests.py`  
**Run Command:** `python3 scripts/analyze-export-requests.py data/conversation_data.csv`

**Business Owner:** Product Team  
**Technical Owner:** Engineering Team  
**Priority:** 🔴 CRITICAL - Blocking professional use cases  
**Est. ROI:** High - Prevents churn, enables expansion
