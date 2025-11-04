# Smart File Selection Implementation

## Overview

Implemented intelligent default file selection for the GitHub repository file tree in the Code Upload Dialog. Instead of selecting all files by default, the system now automatically excludes common patterns like hidden files, dependencies, build artifacts, and IDE files.

## Key Features

### 1. **Centralized Exclusion Patterns** (`/src/config/default-exclusions.ts`)

Created a dedicated configuration file to track all common exclusion patterns, organized by category:

- **Hidden Files**: Files/directories starting with `.` (e.g., `.git`, `.env`, `.DS_Store`)
- **Dependencies**: `node_modules`, `vendor`, `venv`, `__pycache__`, etc.
- **Build Output**: `dist`, `build`, `target`, `*.o`, `*.class`, etc.
- **IDE Files**: `.vscode`, `.idea`, `*.swp`, `.DS_Store`, etc.
- **Test Coverage**: `coverage`, `.nyc_output`, `htmlcov`, etc.
- **Logs & Temp**: `*.log`, `tmp`, `temp`, etc.
- **Cache**: `.cache`, `.next`, `.turbo`, etc.
- **Lock Files**: `package-lock.json`, `yarn.lock`, `Cargo.lock`, etc.

**Benefits:**
- Easy to maintain and update patterns in one place
- Well-documented with descriptions for each pattern
- Categorized for better organization
- Exportable functions for different use cases

### 2. **Smart Selection Utilities** (`/src/lib/smart-file-selection.ts`)

Created utility functions to apply smart default selection:

- `applySmartDefaultSelection()`: Main function that processes repository files and applies exclusion rules
- `formatSelectionStats()`: Formats statistics for display
- `getExclusionSummary()`: Returns top exclusion patterns with counts
- `wouldBeExcluded()`: Check if a specific path would be excluded
- `validateSelection()`: Validates that selection includes at least some files

**Features:**
- Returns detailed statistics about selection (total, selected, excluded)
- Tracks which patterns caused exclusions for debugging
- Provides formatted summaries for user feedback

### 3. **Updated CodeUploadDialog** (`/src/components/chat/CodeUploadDialog.tsx`)

Modified the dialog to use smart defaults:

**Changes:**
1. Imported smart selection utilities
2. Replaced "select all files" logic with `applySmartDefaultSelection()`
3. Added info banner to inform users about smart defaults
4. Added console logging for debugging selection statistics

**User Experience:**
- Blue info banner at the top of file selection step
- Clear message: "Smart defaults applied"
- Explains what was excluded automatically
- Users can still manually adjust selections

## Pattern Matching Logic

The exclusion patterns support glob-style matching:

- `*` - Matches any characters except `/` (single directory level)
- `**` - Matches any characters including `/` (multiple directory levels)
- `?` - Matches any single character
- `.*` - Matches hidden files/directories (starting with `.`)

**Examples:**
- `node_modules/**` - Excludes all files in node_modules directory
- `*.log` - Excludes all log files
- `.git/**` - Excludes all git metadata
- `__pycache__/**` - Excludes Python cache directories

## Statistics & Debugging

When files are loaded, the system logs detailed statistics:

```javascript
console.log("Smart file selection applied:", {
  stats: "150 of 500 files selected (30%)",
  topExclusions: [
    { pattern: "node_modules/**", count: 200 },
    { pattern: ".*", count: 50 },
    { pattern: "dist/**", count: 30 },
    // ...
  ]
});
```

This helps developers understand:
- How many files were selected vs excluded
- Which patterns caused the most exclusions
- Whether the exclusion rules are working as expected

## Updating Exclusion Patterns

To add or modify exclusion patterns, edit `/src/config/default-exclusions.ts`:

```typescript
export const DEFAULT_EXCLUSION_PATTERNS: ExclusionPattern[] = [
  // Add new pattern
  {
    pattern: "your-pattern/**",
    description: "Description of what this excludes",
    category: "category-name",
  },
  // ... existing patterns
];
```

**Categories:**
- `hidden` - Hidden files and directories
- `version-control` - Git, SVN, Mercurial metadata
- `dependencies` - Package manager dependencies
- `build` - Build output and compiled files
- `ide` - IDE and editor files
- `test` - Test coverage and reports
- `logs` - Log files
- `temp` - Temporary files
- `cache` - Cache directories
- `docs` - Documentation build output
- `lock-files` - Package manager lock files

## Benefits

1. **Better User Experience**: Users don't have to manually deselect hundreds of irrelevant files
2. **Faster Diagram Generation**: Fewer files to process means faster API calls
3. **Lower Costs**: Reduced token usage by excluding unnecessary files
4. **Maintainable**: All patterns in one place, easy to update
5. **Transparent**: Users are informed about what was excluded and can adjust
6. **Smart Defaults**: Follows industry best practices for what to include/exclude

## Files Created/Modified

### Created:
- `/src/config/default-exclusions.ts` - Centralized exclusion patterns
- `/src/lib/smart-file-selection.ts` - Smart selection utilities
- `/SMART_FILE_SELECTION.md` - This documentation

### Modified:
- `/src/components/chat/CodeUploadDialog.tsx` - Uses smart defaults instead of selecting all files

## Future Enhancements

Potential improvements for future iterations:

1. **User Preferences**: Allow users to customize default exclusion patterns
2. **Project Type Detection**: Apply different defaults based on detected project type (React, Python, Java, etc.)
3. **Pattern Suggestions**: Suggest additional patterns based on repository structure
4. **Exclusion Preview**: Show preview of what will be excluded before applying
5. **Pattern Templates**: Pre-defined templates for common project types
6. **Export/Import**: Allow users to export/import their custom exclusion patterns
