# PostHog Environment Variables

## Required Environment Variables

Add these variables to your environment configuration files:

### Production (`.env.production` or Vercel Environment Variables)

```bash
# PostHog Analytics Configuration
NEXT_PUBLIC_POSTHOG_KEY=phc_your_project_api_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

### Development (`.env.local` - Optional)

For local development, you typically **don't** need these variables as tracking is disabled in development mode. However, if you want to test PostHog integration locally:

```bash
# PostHog Analytics (Optional - only for testing)
# NEXT_PUBLIC_POSTHOG_KEY=phc_your_test_project_key
# NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com

# Important: You also need to set NODE_ENV=production to enable tracking
# NODE_ENV=production
```

## Getting Your PostHog Credentials

### 1. PostHog Cloud (Recommended)

1. Sign up at [PostHog Cloud](https://app.posthog.com/signup)
2. Create a new project or select an existing one
3. Go to **Project Settings** → **Project Variables**
4. Copy your **Project API Key** (starts with `phc_`)
5. Note your **API Host** (usually `https://us.i.posthog.com` or `https://eu.i.posthog.com`)

### 2. Self-Hosted PostHog

If you're running PostHog on your own infrastructure:

1. Your `NEXT_PUBLIC_POSTHOG_HOST` is your PostHog instance URL
2. Get your Project API Key from Project Settings

## Configuration in Different Environments

### Vercel Deployment

1. Go to your Vercel project settings
2. Navigate to **Environment Variables**
3. Add the following variables:

```
NEXT_PUBLIC_POSTHOG_KEY = phc_your_project_api_key_here
NEXT_PUBLIC_POSTHOG_HOST = https://us.i.posthog.com
```

4. Select the environments: Production, Preview, Development
5. Save changes
6. Redeploy your application

### Local Testing

To test PostHog locally:

```bash
# Terminal 1: Set environment and build
export NODE_ENV=production
export NEXT_PUBLIC_POSTHOG_KEY=phc_your_key
export NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
npm run build
npm start

# Terminal 2: Verify
curl http://localhost:3000
# Check browser console for "RAJA: PostHog initialized in production mode"
```

### Docker Deployment

Add to your `docker-compose.yml`:

```yaml
services:
  app:
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_POSTHOG_KEY=phc_your_project_api_key_here
      - NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

## Environment Variable Details

### `NEXT_PUBLIC_POSTHOG_KEY`

- **Type**: String (Public)
- **Format**: Starts with `phc_`
- **Required**: No (tracking disabled if not set)
- **Purpose**: Identifies your PostHog project
- **Security**: Safe to expose publicly (it's a public API key)

### `NEXT_PUBLIC_POSTHOG_HOST`

- **Type**: URL (Public)
- **Format**: Full URL including protocol
- **Required**: No (tracking disabled if not set)
- **Purpose**: Specifies the PostHog API endpoint
- **Common Values**:
  - `https://us.i.posthog.com` (US region)
  - `https://eu.i.posthog.com` (EU region)
  - Your self-hosted URL (e.g., `https://posthog.yourcompany.com`)

## Validation

To verify your configuration:

```bash
# Run validation script
npm run validate-config

# Or check manually
node -e "console.log('PostHog Key:', process.env.NEXT_PUBLIC_POSTHOG_KEY?.substring(0, 8) + '...')"
node -e "console.log('PostHog Host:', process.env.NEXT_PUBLIC_POSTHOG_HOST)"
```

## Troubleshooting

### Issue: Variables not loading

**Solution**: 
- Restart your development server after adding environment variables
- For `.env.local`, ensure the file is in the project root
- For Vercel, trigger a new deployment after adding variables

### Issue: Tracking not working in production

**Solution**:
1. Verify `NODE_ENV=production`
2. Check environment variables are set correctly
3. Check browser console for errors
4. Verify PostHog project API key is active

### Issue: Variables exposed to client

**Note**: Variables prefixed with `NEXT_PUBLIC_` are **intentionally** exposed to the browser. This is necessary for client-side tracking. PostHog project API keys are safe to expose as they are designed for public use.

## Security Notes

1. **PostHog API Keys are safe to expose**: They are designed for client-side use
2. **Don't use Personal API Keys**: Only use Project API Keys (starting with `phc_`)
3. **Use separate projects**: Consider using different PostHog projects for development and production
4. **Rate limiting**: PostHog has built-in rate limiting to prevent abuse

## Related Documentation

- [PostHog Analytics Guide](./posthog-analytics-guide.md)
- [Configuration System](./configuration.md)
- [Deployment Guide](./deployment.md)

