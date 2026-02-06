# Local Icon URL Transformation

## Overview

Local icons are now returned with full URLs including the domain prefix, making them directly accessible from external applications.

## Implementation

### Environment Variable

The system uses the `NEXT_PUBLIC_APP_URL` environment variable to determine the domain for local icon URLs:

```bash
# Development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Production
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

### Behavior

- **Local Icons**: Relative paths (e.g., `/icons/example.svg`) are automatically prefixed with the domain
  - Input: `/icons/essentials/play.svg`
  - Output: `https://yourdomain.com/icons/essentials/play.svg`

- **Terrastruct Icons**: Already have full URLs, so they remain unchanged
  - Input: `https://icons.terrastruct.com/aws%2Fs3.svg`
  - Output: `https://icons.terrastruct.com/aws%2Fs3.svg`

- **Absolute URLs**: Local icons with absolute URLs are not transformed
  - Input: `https://cdn.example.com/icon.svg`
  - Output: `https://cdn.example.com/icon.svg`

### Fallback

If `NEXT_PUBLIC_APP_URL` is not set, the system falls back to:

```
http://localhost:{PORT}
```

Where `PORT` is determined from the `PORT` environment variable (default: `3000`).

## Code Structure

### Files Modified

1. **`lib/utils/url-transformer.ts`** (new)
   - Contains `transformIconUrl()` and `transformIconUrls()` functions
   - Handles URL transformation logic

2. **`lib/services/icon-storage.ts`** (modified)
   - Updated `getAllIcons()` to apply URL transformation
   - Updated `getIconById()` to apply URL transformation

3. **Environment Files** (modified)
   - `.env.local` - Added `NEXT_PUBLIC_APP_URL`
   - `.env.example` - Added documentation
   - `.env.local.example` - Added documentation

### Usage

The transformation is applied automatically when icons are retrieved from the icon storage service. No changes are needed in API routes or client code.

```typescript
// Before
{
  "id": "local-essentials-036-play-button-7e8a71",
  "url": "/icons/essentials/essentials_036-play button.svg",
  "storageSource": "local"
}

// After (with NEXT_PUBLIC_APP_URL=https://example.com)
{
  "id": "local-essentials-036-play-button-7e8a71",
  "url": "https://example.com/icons/essentials/essentials_036-play button.svg",
  "storageSource": "local"
}
```

## Testing

Unit tests are provided in `tests/unit/utils/url-transformer.test.ts` covering:

- Local icon URL transformation
- Terrastruct icon pass-through
- Absolute URL handling
- Domain with trailing slash
- Fallback behavior

Run tests with:

```bash
npm test tests/unit/utils/url-transformer.test.ts
```

## Production Deployment

When deploying to production, ensure you set the correct domain:

```bash
# Vercel
NEXT_PUBLIC_APP_URL=https://your-production-domain.com

# Docker/Other platforms
export NEXT_PUBLIC_APP_URL=https://your-production-domain.com
```

## Why NEXT_PUBLIC_APP_URL?

The `NEXT_PUBLIC_` prefix makes the variable available on both server and client side in Next.js, providing flexibility for future use cases where URL transformation might be needed client-side.
