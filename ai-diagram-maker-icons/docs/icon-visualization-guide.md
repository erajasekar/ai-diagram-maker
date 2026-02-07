# Icon Visualization Guide

This guide explains how to generate a visual markdown file showing all icons from both Terrastruct and Local sources.

## Overview

The `generate-icons-visualization.ts` script creates a markdown file (`docs/icons-visualization.md`) that displays all icons in a table format with:
- **Icon Image**: Embedded with `<img>` tag (24x24 pixels)
- **Name**: Icon display name
- **Category**: Primary category
- **Subcategory**: Secondary category
- **Keywords**: Comma-separated list of keywords

## Usage

### Quick Start

Run the script using the npm command:

```bash
npm run visualize:icons
```

### What It Does

1. Reads `data/icons-terrastruct.json`
2. Reads `data/icons-local.json`
3. Generates a markdown file with two sections:
   - **Terrastruct Icons**: Icons from external Terrastruct source
   - **Local Icons**: Icons from local `public/icons/` directory
4. Saves output to `docs/icons-visualization.md`

### Output

The generated markdown file includes:
- Total icon counts by source
- Generation timestamps
- Tables with embedded images for visual reference
- All metadata (name, category, subcategory, keywords)

## File Locations

- **Script**: `scripts/generate-icons-visualization.ts`
- **Input Files**:
  - `data/icons-terrastruct.json`
  - `data/icons-local.json`
- **Output File**: `docs/icons-visualization.md`

## Customization

### Change Domain URL

The script uses `https://icons.aidiagrammaker.com` as the base domain for local icons. To change it, edit the `DOMAIN_URL` constant:

```typescript
const DOMAIN_URL = "https://icons.aidiagrammaker.com";
```

**Note**: Terrastruct icons always use their original URLs (`https://icons.terrastruct.com/...`) while local icons use the configured domain.

### Change Output Location

Edit the `OUTPUT_FILE` constant in the script:

```typescript
const OUTPUT_FILE = path.join(DOCS_DIR, "icons-visualization.md");
```

### Modify Icon Size

Change the `width` and `height` attributes in the `generateIconRows` function:

```typescript
const imageTag = `<img src="${icon.url}" width="24" height="24" alt="${icon.name}" />`;
```

### Filter Icons

Add filtering logic before generating rows:

```typescript
// Example: Only show AWS icons
const awsIcons = terrastruct.icons.filter(icon => icon.category === 'aws');
const markdown = generateIconRows(awsIcons);
```

### Add More Columns

Modify the table header and row generation:

```typescript
// Add a URL column
function generateIconRows(icons: Icon[]): string {
  return icons
    .map((icon) => {
      const imageTag = `<img src="${icon.url}" width="24" height="24" alt="${icon.name}" />`;
      const keywords = formatKeywords(icon.keywords);
      return `| ${imageTag} | ${icon.name} | ${icon.category} | ${icon.subcategory} | ${keywords} | ${icon.url} |`;
    })
    .join("\n");
}
```

## Troubleshooting

### Error: Cannot find module '@/lib/types/icon'

Make sure you're running the script from the project root:

```bash
cd /path/to/ai-diagram-maker-icons
npm run visualize:icons
```

### Images Not Displaying

- **Terrastruct icons**: Check if the URLs are accessible (require internet connection) - uses `https://icons.terrastruct.com/...`
- **Local icons**: Check if the domain is accessible (require internet connection) - uses `https://icons.aidiagrammaker.com/icons/...`

### Large File Size

If the output file is too large:
- Consider splitting by category
- Generate separate files for each source
- Reduce image size or use thumbnails

## Examples

### Generate and View

```bash
# Generate the visualization
npm run visualize:icons

# View the output
cat docs/icons-visualization.md

# Or open in your markdown viewer/editor
code docs/icons-visualization.md
```

### Automate with Git Hooks

Add to `.git/hooks/pre-commit` to regenerate on commit:

```bash
#!/bin/bash
npm run visualize:icons
git add docs/icons-visualization.md
```

## Related Scripts

- `npm run import:terrastruct` - Import Terrastruct icons
- `npm run import:local` - Import local icons
- `npm run sync:local` - Sync local icons with filesystem
- `npm run validate:icon-urls` - Validate all icon URLs

## Notes

- The script uses the RAJA logging prefix for easy cleanup
- Generated markdown is saved in the `docs/` folder (per project rules)
- Icons are displayed at 24x24px for consistency
- Tables use standard markdown format compatible with most viewers
