# Custom to Local Rename Summary

This document summarizes the comprehensive rename from "custom" to "local" throughout the project.

## Date
February 5, 2026

## Motivation
To align all terminology consistently with the `storageSource: "local"` that was already being used in the codebase. The term "local" better describes icons that are hosted locally in the project rather than referenced from external sources.

## Changes Made

### 1. Script Files Renamed

| Old Name | New Name |
|----------|----------|
| `scripts/import-custom.ts` | `scripts/import-local.ts` |
| `scripts/sync-custom-icons.ts` | `scripts/sync-local-icons.ts` |
| `scripts/lib/custom-icon-helper.ts` | `scripts/lib/local-icon-helper.ts` |

### 2. NPM Scripts Updated (`package.json`)

| Old Script | New Script |
|------------|------------|
| `import:custom` | `import:local` |
| `sync:custom` | `sync:local` |

**Usage:**
```bash
npm run import:local  # Import local icons
npm run sync:local    # Sync local icons
```

### 3. Function Names Updated

#### `scripts/import-local.ts`
- `importCustomIcons()` → `importLocalIcons()`
- `scanCustomIcons()` → `scanLocalIcons()`
- Interface `CustomMetadataOverride` → `LocalMetadataOverride`
- Metadata file reference: `custom-metadata.json` → `local-metadata.json`

#### `scripts/sync-local-icons.ts`
- `syncCustomIcons()` → `syncLocalIcons()`
- `loadExistingCustomIcons()` → `loadExistingLocalIcons()`
- `validateCustomIcons()` → `validateLocalIcons()`
- Data file reference: `icons-custom.json` → `icons-local.json`

#### `scripts/lib/local-icon-helper.ts`
- Interface `CustomIconInput` → `LocalIconInput`
- `generateCustomIconUrl()` → `generateLocalIconUrl()`
- `generateCustomIconPath()` → `generateLocalIconPath()`
- `createCustomIcon()` → `createLocalIcon()`
- `validateCustomIcons()` → `validateLocalIcons()`

### 4. Attribution Updated

The attribution field for local icons has been changed from `"Custom"` to `"Local"`:

**In `scripts/import-local.ts`:**
```typescript
attribution: "Local",  // was "Custom"
```

**In `tests/fixtures/mock-icons.ts`:**
```typescript
attribution: "Local",  // was "Custom"
```

### 5. Console Log Messages Updated

All console messages have been updated to reference "local" instead of "custom":
- "Starting local icon import..." (was "custom icon import")
- "Found X local icons" (was "custom icons")
- "No local icons found" (was "custom icons")
- "Generating metadata for local icons..." (was "custom icons")
- "Total local icons: X" (was "custom icons")
- "Local icons by category:" (was "Custom icons")

### 6. Documentation References

All JSDoc comments and inline documentation have been updated:
- "Local Icon Import Script" (was "Custom Icon Import Script")
- "Local Icon Helper" (was "Custom Icon Helper")
- "Sync Local Icons Script" (was "Sync Custom Icons Script")

## Data Files

The data file for local icons is:
- `data/icons-local.json` (already existed with this name)

The metadata override file (if used) should be:
- `public/icons/local-metadata.json` (previously `custom-metadata.json`)

## Migration Notes

### For Users
1. Update any scripts or commands that use the old NPM script names
2. If you have `custom-metadata.json`, rename it to `local-metadata.json`
3. Icons with `attribution: "Custom"` will be regenerated with `attribution: "Local"` on next import

### For Developers
1. All imports referencing the old filenames have been updated
2. TypeScript type checking passes successfully
3. The codebase now consistently uses "local" terminology throughout

## Verification

✅ Files successfully renamed
✅ All imports updated
✅ TypeScript compilation successful
✅ NPM scripts updated and functional
✅ Attribution field updated
✅ Console messages updated
✅ Documentation updated

## Related Files

Files that remain unchanged (correctly use "local"):
- `data/icons-local.json` - Already using correct naming
- `lib/types/icon.ts` - Uses `storageSource: "local"`
- `lib/services/icon-loader.ts` - Already references `icons-local.json`
- Icon search and service layers - Already use "local" terminology

## Future References

When referring to icons hosted within this project:
- ✅ Use: "local icons", "local storage", `storageSource: "local"`
- ❌ Avoid: "custom icons", "custom storage"

The term "custom" should only appear in legacy documentation that explicitly notes the historical naming.
