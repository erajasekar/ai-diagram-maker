# D2 Node Analyzer

Analyze D2 diagram node usage patterns across your database.

## Quick Start

### Option 1: Complete Workflow (Recommended)

Run both fetch and analysis in one command:

```bash
# Load environment variables
set -a && source .env.local && set +a

# Run complete analysis
./scripts/d2-node-analyzer/run-analysis.sh 01-01-2020 31-12-2030
```

### Option 2: Step-by-Step

Run fetch and analysis separately for more control:

```bash
# Step 1: Fetch diagrams from database
set -a && source .env.local && set +a
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2020 31-12-2030

# Step 2: Analyze the fetched diagrams
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i scripts/d2-node-analyzer/d2-diagrams-01-01-2020-31-12-2030.txt
```

## Scripts

### 1. `run-analysis.sh` - Complete Workflow

Runs both fetch and analysis steps automatically.

**Usage:**
```bash
./scripts/d2-node-analyzer/run-analysis.sh START_DATE END_DATE
```

**Example:**
```bash
./scripts/d2-node-analyzer/run-analysis.sh 01-02-2026 04-02-2026
```

---

### 2. `fetch-diagrams.sh` - Fetch from Database

Fetches diagram codes from the database using raw SQL (via psql).

**Usage:**
```bash
./scripts/d2-node-analyzer/fetch-diagrams.sh START_DATE END_DATE [OUTPUT_FILE]
```

**Arguments:**
- `START_DATE`: Date in format DD-MM-YYYY (e.g., 01-01-2020)
- `END_DATE`: Date in format DD-MM-YYYY (e.g., 31-12-2030)
- `OUTPUT_FILE`: (Optional) Custom output file path

**Output:**
- Text file with diagram codes separated by `---DIAGRAM_SEPARATOR---`
- Default: `d2-diagrams-DD-MM-YYYY-DD-MM-YYYY.txt`

**Prerequisites:**
- `DATABASE_URL` environment variable
- `psql` installed

**Example:**
```bash
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2026 31-01-2026
./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2026 31-01-2026 custom-output.txt
```

---

### 3. `analyze-d2-nodes.ts` - Analyze Diagrams

Analyzes D2 diagram codes and counts node label usage.

**Usage:**
```bash
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts [options]
```

**Options:**
- `-i, --input <file>`: Input file with D2 code (default: sample-d2-input.txt)
- `-o, --output <file>`: Output file for results (default: d2-node-analysis-output.txt)
- `-s, --separator <string>`: Diagram separator (default: ---DIAGRAM_SEPARATOR---)
- `--source <file|db>`: Source type - 'file' or 'db' (default: file)
- `--start <iso-date>`: Start date for db mode (ISO format)
- `--end <iso-date>`: End date for db mode (ISO format)
- `-h, --help`: Show help

**Examples:**

**Analyze from file** (recommended):
```bash
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i d2-diagrams-01-01-2020-31-12-2030.txt
```

**Analyze from database** (legacy, may hit connection limits):
```bash
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts --source db --start 2026-02-01T00:00:00.000Z --end 2026-02-04T23:59:59.999Z
```

---

## Prerequisites

### For Database Fetching

1. **PostgreSQL Client**
   ```bash
   # macOS
   brew install postgresql
   
   # Ubuntu
   sudo apt-get install postgresql-client
   ```

2. **Python 3**
   ```bash
   # macOS
   brew install python3
   
   # Ubuntu
   sudo apt-get install python3
   ```
   Note: Python is used to properly parse CSV output from the database.

3. **Environment Variables**
   ```bash
   # Load from .env.local
   set -a && source .env.local && set +a
   
   # Or set manually
   export DATABASE_URL='postgresql://...'
   ```

### For Analysis

1. **Node.js and tsx**
   ```bash
   npm install -g tsx
   # Or use npx tsx
   ```

## Output Files

```
scripts/d2-node-analyzer/
├── d2-diagrams-DD-MM-YYYY-DD-MM-YYYY.txt    # Fetched diagram codes
└── d2-node-analysis-DD-MM-YYYY-DD-MM-YYYY.txt  # Analysis results
```

## Features

- ✅ Extracts unique node labels from D2 diagrams
- ✅ Counts nested field usage within nodes
- ✅ Analyzes multiple diagrams in batch
- ✅ Filters out ERD and class diagrams
- ✅ Skips empty diagrams
- ✅ Provides detailed statistics
- ✅ No database connection limits (uses raw SQL)

## Workflow Benefits

### Why Split Fetch and Analysis?

1. **No Connection Limits**: Raw SQL via `psql` avoids Prisma/Supabase connection pooling issues
2. **Reusable Data**: Fetch once, analyze many times
3. **Fast Iteration**: Modify analysis without re-querying database
4. **Simple Setup**: No service role keys needed
5. **Portable**: Text files can be shared and archived

## Common Use Cases

### Analyze Recent Activity
```bash
./scripts/d2-node-analyzer/run-analysis.sh 01-02-2026 04-02-2026
```

### Analyze All Historical Data
```bash
./scripts/d2-node-analyzer/run-analysis.sh 01-01-2020 31-12-2030
```

### Re-analyze Existing Data
```bash
# Already have the fetched data, just re-run analysis
tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i d2-diagrams-01-01-2020-31-12-2030.txt
```

## Troubleshooting

### Database Connection Error
```bash
# Verify DATABASE_URL is set
echo $DATABASE_URL

# Load environment variables
set -a && source .env.local && set +a

# Test connection
psql "$DATABASE_URL" -c "SELECT 1;"
```

### No Diagrams Found
- Check date range (dates are UTC)
- Verify diagrams exist with `storageType = 'database'`
- Ensure `diagramCode` is not null

### Invalid Date Format
Dates must be `DD-MM-YYYY`:
- ✅ Correct: `01-01-2020`
- ❌ Wrong: `2020-01-01`

## Documentation

For detailed information, see [D2 Node Analyzer Workflow Guide](../../docs/d2-node-analyzer-workflow.md)

## Files

| File | Purpose |
|------|---------|
| `run-analysis.sh` | Complete workflow runner |
| `fetch-diagrams.sh` | Fetch diagrams from database |
| `format-diagrams.py` | CSV formatter helper (used by fetch script) |
| `analyze-d2-nodes.ts` | Analyze diagram nodes |
| `d2_analyzer.js` | Core analysis logic |
| `d2_splitter.js` | Diagram splitting utilities |
| `README.md` | This file |

## Notes

- Dates are interpreted as UTC timestamps
- Only latest revision per diagram is analyzed
- ERD/UML class diagrams are automatically filtered
- Empty diagrams (< 3 lines) are automatically skipped

---

## Icon Availability Automation

### `update-icon-availability.ts` - Automate Icon Availability Check

Automates the process of checking icon availability for D2 nodes listed in the markdown file.

**Quick Start:**

```bash
# 1. Start the Next.js server (in a separate terminal)
npm run dev

# 2. Run the icon availability script
npm run update-icon-availability
```

**What it does:**
- Searches for icons using local icon search API
- Automatically replaces localhost URLs with production domain (`https://icons.aidiagrammaker.com`)
- Updates the markdown table with checkboxes and icon URLs
- Creates a backup file before making changes
- Processes ~167 nodes (takes about 1-2 minutes)

**How it works:**
1. Calls local API at `http://localhost:3000` for icon search
2. Gets icon URL from API response
3. Replaces any `http://localhost:*` URLs with `https://icons.aidiagrammaker.com`
4. Saves the production URL in the markdown table

**Detailed documentation:** See `/docs/scripts/icon-availability-automation.md`

**Files:**
- `sortlisted-icons-phase1.md` - Main markdown file with node icon availability data
- `update-icon-availability.ts` - Automation script
- `sortlisted-icons-phase1.backup.[timestamp].md` - Auto-generated backup files
