# User Conversion & Behavior Analysis

This folder contains documentation and analysis reports related to user conversion, behavior patterns, and feature requests.

## Documents

### 🎯 Action Plans (START HERE)

- **[QUICK_PRIORITIES.md](./QUICK_PRIORITIES.md)** ⭐ **[READ THIS FIRST]**  
  Quick reference guide with prioritized features and t-shirt sizes. Perfect for fast decision-making.

- **[ROADMAP_VISUAL.md](./ROADMAP_VISUAL.md)** 📊 **[VISUAL GUIDE]**  
  Visual roadmap with charts, timelines, and decision trees. Easy to scan and understand.

- **[PRIORITIZED_ROADMAP.md](./PRIORITIZED_ROADMAP.md)** 📋 **[COMPLETE DETAILS]**  
  Complete prioritized roadmap with effort estimates, ROI calculations, and implementation phases.

- **[Complete-Feature-Analysis-Summary.md](./Complete-Feature-Analysis-Summary.md)** 📈  
  Executive summary synthesizing all analyses with business impact, revenue projections, and strategic recommendations.

### 📊 Deep Dive Analysis Reports

- **[Import-Requests-Deep-Dive.md](./Import-Requests-Deep-Dive.md)** 👑  
  Analysis of 586 import-related prompts (869 mentions - HIGHEST VOLUME), identifying migration friction and data visualization needs.

- **[Style-Customization-Deep-Dive.md](./Style-Customization-Deep-Dive.md)** 🥈  
  Analysis of 620 style prompts (843 mentions - SECOND HIGHEST), revealing massive credit waste from styling iterations.

- **[Share-Collaboration-Deep-Dive.md](./Share-Collaboration-Deep-Dive.md)** 💰  
  Analysis of 327 collaboration prompts (381 mentions), showing highest ROI opportunity for team expansion revenue.

- **[Capability-Issues-Deep-Dive.md](./Capability-Issues-Deep-Dive.md)**  
  Detailed analysis of 253+ "Can you..." capability questions from paid users, categorized by feature type with actionable recommendations.

- **[Need-Requests-Deep-Dive.md](./Need-Requests-Deep-Dive.md)**  
  Analysis of 209 "I want/need..." explicit feature requests from paid users, prioritized by business impact and user value.

- **[Export-Requests-Deep-Dive.md](./Export-Requests-Deep-Dive.md)**  
  Analysis of 182 export-related prompts (196 keyword mentions), revealing critical gaps in PDF/PNG export for professional use.

- **[HowTo-Questions-Deep-Dive.md](./HowTo-Questions-Deep-Dive.md)**  
  Analysis of 49 "How do I..." questions from paid users, revealing documentation gaps and feature discoverability issues.

- **[Conversion-Analysis-Summary.md](./Conversion-Analysis-Summary.md)**  
  Comprehensive summary of user conversion analysis, including credit usage patterns, error rates, and engagement metrics.

- **[prompt_analysis_report.md](./prompt_analysis_report.md)**  
  Detailed analysis report of user prompts and conversation patterns.

### 📚 Guides

- **[User-Conversion-Analysis-Guide.md](./User-Conversion-Analysis-Guide.md)**  
  Complete guide for analyzing user conversion data, including SQL queries, Python scripts, and interpretation guidelines.

- **[Quick-Conversion-Analysis-Setup.md](./Quick-Conversion-Analysis-Setup.md)**  
  Quick start guide for running conversion analysis with step-by-step instructions.

## Related Scripts

Analysis scripts are located in the `scripts/diagram-conversation-analysis/` folder:

- `scripts/diagram-conversation-analysis/run-conversion-analysis.sh` - Main script to extract data and run analysis
- `scripts/diagram-conversation-analysis/analyze-user-conversion.py` - Python script for automated analysis
- `scripts/diagram-conversation-analysis/analyze-capability-requests-simple.py` - Detailed capability question analysis
- `scripts/diagram-conversation-analysis/analyze-howto-requests.py` - How-to question analysis
- `scripts/diagram-conversation-analysis/analyze-need-requests.py` - Need/want request analysis
- `scripts/diagram-conversation-analysis/analyze-export-requests.py` - Export/download request analysis
- `scripts/diagram-conversation-analysis/analyze-import-requests.py` - Import/upload request analysis (HIGHEST VOLUME)
- `scripts/diagram-conversation-analysis/analyze-share-requests.py` - Share/collaboration request analysis
- `scripts/diagram-conversation-analysis/analyze-style-requests.py` - Style/customization request analysis

## SQL Queries

SQL queries for data extraction are in `scripts/diagram-conversation-analysis/sql-queries/` folder:

- `scripts/diagram-conversation-analysis/sql-queries/user-conversion-analysis.sql` - Main conversion analysis query
- `scripts/diagram-conversation-analysis/sql-queries/extract-user-prompts.sql` - User prompt extraction query

## Quick Start

To run a complete conversion analysis:

```bash
# Export DATABASE_URL first
export DATABASE_URL='your-connection-string'

# Run the main analysis
./scripts/diagram-conversation-analysis/run-conversion-analysis.sh

# Run specific deep-dive analyses
python3 scripts/diagram-conversation-analysis/analyze-capability-requests-simple.py data/conversation_data.csv
python3 scripts/diagram-conversation-analysis/analyze-howto-requests.py data/conversation_data.csv
python3 scripts/diagram-conversation-analysis/analyze-need-requests.py data/conversation_data.csv
python3 scripts/diagram-conversation-analysis/analyze-export-requests.py data/conversation_data.csv
python3 scripts/diagram-conversation-analysis/analyze-import-requests.py data/conversation_data.csv
python3 scripts/diagram-conversation-analysis/analyze-share-requests.py data/conversation_data.csv
python3 scripts/diagram-conversation-analysis/analyze-style-requests.py data/conversation_data.csv
```

## ⚡ Quick Start

**Want to know what to build next?**

1. 📋 **[QUICK_PRIORITIES.md](./QUICK_PRIORITIES.md)** - Fast reference with t-shirt sizes
2. 📊 **[PRIORITIZED_ROADMAP.md](./PRIORITIZED_ROADMAP.md)** - Complete roadmap with ROI
3. 📈 **[Complete-Feature-Analysis-Summary.md](./Complete-Feature-Analysis-Summary.md)** - Executive summary

## Key Findings Summary

### Top Priority Features (100% from Paid Users)
1. **Import** (869 mentions) 👑 - Biggest growth blocker
2. **Style** (843 mentions) 🥈 - Massive credit waste ($3.6K/yr savings)
3. **Share** (381 mentions) 💰 - Highest revenue multiplier (3-5x)
4. **Export** (196 mentions) 🚨 - Professional use blocker

### Immediate Actions (This Week - Quick Wins)
- ✅ PDF Export (1 day) - Unblocks professional use
- ✅ Theme Picker (2 days) - Reduces AI calls by 30%
- ✅ Orientation Toggle (1 day) - Stops layout iterations
- ✅ Share Links (2 days) - Enables viral growth

### User Behavior Insights
- 92% of responses take >10s (slow response issue)
- 0% of users hitting credit limits (generous free tier)
- 100% of feature requests from PAID users (validated demand)

### Capability Questions (253 total, all from paid users)
1. Layout & Orientation Control (20 questions)
2. Import/Upload Capabilities (20 questions)
3. Export/Download Options (20 questions)
4. Visual Editing & Modification (20 questions)
5. Styling & Appearance (20 questions)

### How-To Questions (49 total, all from paid users)
1. Layout & Formatting (20 questions) - Users don't know how to accomplish layout tasks
2. Styling & Colors (4 questions) - Syntax not discoverable
3. Connections & Arrows (4 questions) - Connection types unclear

### Need/Want Requests (209 total, all from paid users)
1. Export Options (20 requests) - Need professional output formats
2. Visual Customization (20 requests) - Need brand alignment
3. Diagram Types (20 requests) - Need UML and architecture templates
4. Layout Control (20 requests) - Need precise positioning
5. Collaboration (16 requests) - Need team features

### Export Requests (182 prompts, 196 keyword mentions)
1. PDF Export (20 mentions) - Critical for professional use
2. Document Use (20 mentions) - Word, PRDs, reports
3. Image Formats - PNG/JPG for presentations

### Import Requests (586 prompts, 869 mentions - HIGHEST VOLUME!)
1. Database Schema (20 mentions) - SQL DDL to ERD
2. Mermaid Import - Migration from #1 competitor
3. JSON/CSV - Data visualization
4. Code/Repository - Architecture diagrams
5. Image to Diagram - AI-powered conversion

### Share/Collaboration (327 prompts, 381 mentions)
1. Shareable Links (20 mentions) - Viral growth opportunity
2. Team Workspaces (20 mentions) - B2B revenue enabler
3. View-Only Access - Stakeholder sharing

### Style/Customization (620 prompts, 843 mentions - SECOND HIGHEST!)
1. Colors/Color Scheme (20 mentions) - Brand compliance critical
2. Arrows & Lines (20 mentions) - Connection styling
3. Theme Selection (20 mentions) - Professional presets needed

## Updating Analysis

To refresh the analysis with new data:

```bash
# Force re-export from database
./scripts/diagram-conversation-analysis/run-conversion-analysis.sh --force-export
```

---

**Last Updated:** 2026-01-31  
**Maintainer:** Product Team
