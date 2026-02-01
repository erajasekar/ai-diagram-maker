# User Conversion & Behavior Analysis

This folder contains documentation and analysis reports related to user conversion, behavior patterns, and feature requests.

## Documents

### 📊 Analysis Reports

- **[Conversion-Analysis-Summary.md](./Conversion-Analysis-Summary.md)**  
  Comprehensive summary of user conversion analysis, including credit usage patterns, error rates, and engagement metrics.

- **[Capability-Issues-Deep-Dive.md](./Capability-Issues-Deep-Dive.md)**  
  Detailed analysis of 253+ "Can you..." capability questions from paid users, categorized by feature type with actionable recommendations.

- **[HowTo-Questions-Deep-Dive.md](./HowTo-Questions-Deep-Dive.md)**  
  Analysis of 49 "How do I..." questions from paid users, revealing documentation gaps and feature discoverability issues.

- **[Need-Requests-Deep-Dive.md](./Need-Requests-Deep-Dive.md)**  
  Analysis of 209 "I want/need..." explicit feature requests from paid users, prioritized by business impact and user value.

### 📚 Guides

- **[User-Conversion-Analysis-Guide.md](./User-Conversion-Analysis-Guide.md)**  
  Complete guide for analyzing user conversion data, including SQL queries, Python scripts, and interpretation guidelines.

- **[Quick-Conversion-Analysis-Setup.md](./Quick-Conversion-Analysis-Setup.md)**  
  Quick start guide for running conversion analysis with step-by-step instructions.

## Related Scripts

Analysis scripts are located in the `scripts/` folder at the project root:

- `scripts/run-conversion-analysis.sh` - Main script to extract data and run analysis
- `scripts/analyze-user-conversion.py` - Python script for automated analysis
- `scripts/analyze-capability-requests-simple.py` - Detailed capability question analysis
- `scripts/analyze-howto-requests.py` - How-to question analysis
- `scripts/analyze-need-requests.py` - Need/want request analysis

## SQL Queries

SQL queries for data extraction are in `sql-queries/` folder:

- `sql-queries/user-conversion-analysis.sql` - Main conversion analysis query
- `sql-queries/extract-user-prompts.sql` - User prompt extraction query

## Quick Start

To run a complete conversion analysis:

```bash
# Export DATABASE_URL first
export DATABASE_URL='your-connection-string'

# Run the main analysis
./scripts/run-conversion-analysis.sh

# Run specific deep-dive analyses
python3 scripts/analyze-capability-requests-simple.py data/conversation_data.csv
python3 scripts/analyze-howto-requests.py data/conversation_data.csv
python3 scripts/analyze-need-requests.py data/conversation_data.csv
```

## Key Findings Summary

### User Behavior
- 92% of responses take >10s (slow response issue)
- 0% of users hitting credit limits (generous free tier)
- High engagement from paid users

### Feature Requests (by volume)
1. **Import** (869 mentions) - CSV, JSON, Mermaid, PlantUML
2. **Style** (843 mentions) - Colors, themes, fonts
3. **Share** (381 mentions) - Collaboration features
4. **Export** (196 mentions) - PDF, PNG downloads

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

## Updating Analysis

To refresh the analysis with new data:

```bash
# Force re-export from database
./scripts/run-conversion-analysis.sh --force-export
```

---

**Last Updated:** 2026-01-31  
**Maintainer:** Product Team
