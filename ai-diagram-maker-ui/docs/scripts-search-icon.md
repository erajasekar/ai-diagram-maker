# Icon Search Script

Quick CLI to check if an icon exists for a keyword and optionally preview it in the terminal.

## Setup

1. **Environment variables** (in `.env.local` or your shell):

   - `ICON_SEARCH_SERVER_URL` – base URL of the icon search API (e.g. `https://icons.aidiagrammaker.com`)
   - `ICON_SEARCH_API_KEY` – API key for the icon search service

2. **Optional – terminal icon preview**

   Install `sharp` and `terminal-image` to render icons in the terminal:

   ```bash
   npm install -D sharp terminal-image
   ```

   Without these, the script still prints icon name, category, and URL.

## Usage

```bash
# Search with a single keyword (limit 1)
npm run search-icon -- "Application Load Balancer"

# Search with multiple results
npm run search-icon -- "database" --limit 3

# Or with npx/tsx
npx tsx scripts/search-icon.ts "API Gateway" --limit 2
```

## API

The script calls the icon search API with a POST body:

```json
{
  "query": "Application Load Balancer",
  "limit": 1
}
```

- **Server URL**: `ICON_SEARCH_SERVER_URL` + `/api/icons/search`
- **Headers**: `Content-Type: application/json`, `x-api-key: ICON_SEARCH_API_KEY`

## Output

- Whether an icon was found
- **First icon URL is copied to the clipboard** (macOS: `pbcopy`, Windows: `clip`, Linux: `xclip` or `xsel`)
- For each result: name, category, subcategory, URL
- In-terminal image preview (if `sharp` and `terminal-image` are installed)
