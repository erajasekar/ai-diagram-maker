# Icon Availability Automation Script

This document describes how to use the automated icon availability checker script for D2 node analysis.

## Overview

The script `update-icon-availability.ts` automates the process of checking icon availability for D2 nodes by:

1. Reading the markdown table from `sortlisted-icons-phase1.md`
2. Searching for each node name using the icon search API
3. Updating the "Present" column with checkboxes (✓ if icon found, ☐ if not found)
4. Updating the "Image URL" column with the actual icon URL (as an img tag)
5. Setting the "Matched" column to unchecked checkboxes for manual verification

## Prerequisites

1. **Node.js 18+** - The script uses the native `fetch` API
2. **tsx** - TypeScript execution environment (`npm install -g tsx` or use via npx)
3. **Next.js server running** - The script calls the icon search API endpoint

## Instructions

### Step 1: Start the Next.js Development Server

Before running the script, make sure your Next.js application is running:

```bash
# From the project root (ai-diagram-maker-ui)
npm run dev
```

The server should start on `http://localhost:3000` (default port).

### Step 2: Run the Icon Availability Script

From the project root, run:

```bash
# Run with tsx
tsx scripts/d2-node-analyzer/update-icon-availability.ts

# Or if you don't have tsx installed globally, use npx
npx tsx scripts/d2-node-analyzer/update-icon-availability.ts
```

### Step 3: Monitor the Progress

The script will:
- Create a backup file with timestamp (e.g., `sortlisted-icons-phase1.backup.1234567890.md`)
- Process each node one by one
- Display progress in the console with "RAJA" prefix for easy tracking
- Add a 500ms delay between requests to avoid rate limiting

Example output:
```
RAJA: Starting icon availability check...
RAJA: Reading file: /path/to/sortlisted-icons-phase1.md
RAJA: Backup created: /path/to/sortlisted-icons-phase1.backup.1707321600000.md
RAJA: Table found at line 5

RAJA: [1] Processing: "notes"
RAJA: ✅ Icon found for "notes": https://icons.terrastruct.com/...

RAJA: [2] Processing: "legend"
RAJA: ❌ No icon found for "legend"
...
```

### Step 4: Review the Results

After completion, the script shows a summary:

```
============================================================
RAJA: Icon availability check completed!
============================================================
Total nodes processed: 167
Icons found: 145
Icons not found: 22
Updated file: /path/to/sortlisted-icons-phase1.md
Backup file: /path/to/sortlisted-icons-phase1.backup.1707321600000.md
============================================================
```

### Step 5: Manual Verification

Open the updated `sortlisted-icons-phase1.md` file and:

1. Review each row with an icon (Present column shows `- [x]`)
2. Verify if the icon matches the node name appropriately
3. If the match is correct, change the Matched column from `- [ ]` to `- [x]`

## Table Format

The updated table will have this format:

```markdown
| Nodes | Present | URL | Matched |
|-------|---------|-----|---------|
| notes | - [x] | <img src="https://icons.terrastruct.com/..." width="24" height="24" /> | - [ ] |
| legend | - [ ] | | - [ ] |
```

- **Nodes**: The D2 node name
- **Present**: Checkbox - `- [x]` if icon found, `- [ ]` if not found
- **URL**: Image tag with icon URL (empty if not found)
- **Matched**: Checkbox - `- [ ]` (unchecked) for manual verification

## Troubleshooting

### Error: Next.js server is not running

```
⚠️  ERROR: Next.js server is not running or not accessible!
Please start the Next.js server first: npm run dev
Expected server at: http://localhost:3000
```

**Solution**: Start the Next.js development server before running the script.

### Error: Cannot find module

**Solution**: Make sure you have `tsx` installed and you're running the command from the project root:

```bash
# Install tsx globally
npm install -g tsx

# Or use npx (no installation needed)
npx tsx scripts/d2-node-analyzer/update-icon-availability.ts

# Also ensure you're using Node.js 18+
node --version
```

### Different Port

If your Next.js server runs on a different port (e.g., 3001), edit the script:

```javascript
const API_BASE_URL = 'http://localhost:3001'; // Change the port here
```

### Rate Limiting

If you encounter rate limiting issues, you can increase the delay between requests in the script:

```javascript
// Change from 500ms to 1000ms (1 second)
await delay(1000);
```

## Backup and Recovery

The script automatically creates a backup file before making changes. If something goes wrong:

1. Find the backup file (named `sortlisted-icons-phase1.backup.[timestamp].md`)
2. Copy it back to restore the original:

```bash
cp sortlisted-icons-phase1.backup.1707321600000.md sortlisted-icons-phase1.md
```

## Script Location

```
ai-diagram-maker-ui/
└── scripts/
    └── d2-node-analyzer/
        ├── update-icon-availability.ts
        └── sortlisted-icons-phase1.md
```

## Notes

- The script processes nodes sequentially to avoid overwhelming the API
- All console logs include "RAJA" prefix for easy filtering
- The script preserves the original markdown file structure
- Icon URLs are embedded as HTML `<img>` tags for preview in markdown viewers
