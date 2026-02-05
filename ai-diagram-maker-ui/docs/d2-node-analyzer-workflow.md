# D2 Node Analyzer Workflow Guide

This guide explains the two-step workflow for analyzing D2 diagram nodes from the database.

## Overview

The analysis is split into two scripts:

1. **`fetch-diagrams.sh`** - Fetches diagram codes from database using raw SQL
2. **`analyze-d2-nodes.ts`** - Analyzes the fetched diagrams and counts node usage

This separation avoids database connection limits and allows for repeated analysis without re-querying the database.

## Prerequisites

### For Data Fetching (fetch-diagrams.sh)

- PostgreSQL client (`psql`) installed
- `DATABASE_URL` environment variable set
- Access to the database

### For Analysis (analyze-d2-nodes.ts)

- Node.js and `tsx` installed
- No database connection required (works with text file)

## Workflow

### Step 1: Fetch Diagrams from Database

Use the shell script to extract diagram codes from the database:

```bash
# Load environment variables
set -a && source .env.local && set +a

# Fetch diagrams with date range
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2020 31-12-2030

# Or specify custom output file
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2020 31-12-2030 my-diagrams.txt
```

**Arguments:**
- `START_DATE`: Start date in format `DD-MM-YYYY` (e.g., `01-01-2020`)
- `END_DATE`: End date in format `DD-MM-YYYY` (e.g., `31-12-2030`)
- `OUTPUT_FILE`: (Optional) Custom output file path

**Output:**
- Text file with diagram codes separated by `---DIAGRAM_SEPARATOR---`
- Default filename: `d2-diagrams-DD-MM-YYYY-DD-MM-YYYY.txt`

### Step 2: Analyze the Fetched Diagrams

Use the TypeScript analyzer to process the fetched diagrams:

```bash
# Analyze the fetched diagrams
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i scripts/d2-node-analyzer/d2-diagrams-01-01-2020-31-12-2030.txt

# Or with custom output
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i my-diagrams.txt -o my-analysis.txt
```

**Options:**
- `-i, --input <file>`: Input file containing D2 code (from Step 1)
- `-o, --output <file>`: Output file for analysis results
- `-s, --separator <string>`: Diagram separator (default: `---DIAGRAM_SEPARATOR---`)

**Output:**
- Analysis text file with node counts and statistics
- Console output with summary

## Complete Example

```bash
#!/bin/bash

# 1. Load environment variables
set -a && source .env.local && set +a

# 2. Fetch diagrams for January 2026
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2026 31-01-2026

# 3. Analyze the fetched diagrams
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i scripts/d2-node-analyzer/d2-diagrams-01-01-2026-31-01-2026.txt

# Output will be saved to d2-node-analysis-output.txt
```

## Benefits of This Approach

1. **No Connection Limits**: Raw SQL via `psql` doesn't hit Prisma/Supabase connection limits
2. **Reusable Data**: Fetch once, analyze multiple times
3. **Fast Iteration**: Modify analysis logic without re-querying database
4. **Simple Setup**: No service role keys or RLS bypass needed
5. **Portable Data**: Text files can be shared or archived

## Troubleshooting

### Database Connection Issues

If you get connection errors:

```bash
# Check if DATABASE_URL is set
echo $DATABASE_URL

# Load from .env.local
set -a && source .env.local && set +a

# Test connection
psql "$DATABASE_URL" -c "SELECT 1;"
```

### No Diagrams Found

If the script reports no diagrams:

1. Check the date range - dates are in UTC
2. Verify diagrams exist in the database
3. Ensure diagrams have `storageType = 'database'`

### Invalid Date Format

Dates must be in `DD-MM-YYYY` format:

```bash
# ✓ Correct
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2020 31-12-2030

# ✗ Wrong
./scripts/d2-node-analyzer/fetch-diagrams.sh 2020-01-01 2030-12-31
```

## File Locations

```
scripts/d2-node-analyzer/
├── fetch-diagrams.sh              # Step 1: Fetch from database
├── analyze-d2-nodes.ts            # Step 2: Analyze diagrams
├── d2-diagrams-*.txt              # Fetched diagram data
└── d2-node-analysis-output.txt    # Analysis results
```

## Quick Reference

### Fetch Recent Diagrams (Last Month)

```bash
set -a && source .env.local && set +a
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2026 04-02-2026
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i scripts/d2-node-analyzer/d2-diagrams-01-01-2026-04-02-2026.txt
```

### Fetch All Historical Diagrams

```bash
set -a && source .env.local && set +a
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2020 31-12-2030
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i scripts/d2-node-analyzer/d2-diagrams-01-01-2020-31-12-2030.txt
```

## Notes

- The fetch script uses `DISTINCT ON` to get only the latest revision per diagram
- ERD and class diagrams are filtered during analysis (not during fetch)
- Empty diagrams (< 3 lines) are filtered during analysis
- Dates are interpreted as UTC timestamps
- The separator `---DIAGRAM_SEPARATOR---` must match between fetch and analyze scripts
