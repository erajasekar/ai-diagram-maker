# Quick Start Guide for Developers

This is the TL;DR version. For detailed instructions, see [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md).

## Prerequisites

- Node.js 18+
- Supabase account (free)
- Google Cloud account (free)

## Setup Steps (30 minutes)

### 1. Clone and Install

```bash
git clone <repository-url>
cd ai-diagram-maker-ui
npm install
```

### 2. Setup Supabase (10 min)

1. Create project at [supabase.com](https://supabase.com)
2. Get credentials:
   - **Settings → API**: Copy URL and anon key
   - **Settings → Database → Connection string**: Copy both pooler (port 6543) and direct (port 5432) URLs

### 3. Setup Google OAuth (10 min)

1. Create project at [console.cloud.google.com](https://console.cloud.google.com)
2. **APIs & Services → Credentials → Create OAuth Client ID**
3. Add redirect URIs:
   - `http://localhost:3000/api/auth/callback`
   - `https://[your-project].supabase.co/auth/v1/callback`
4. In Supabase: **Authentication → Providers → Google** - paste Client ID and Secret

### 4. Configure Environment

Create `.env.local`:

```bash
# Database (Required)
SUPABASE_DATABASE_URL="postgresql://postgres.xxxxx:[PASSWORD]@...pooler.supabase.com:6543/postgres"
SUPABASE_DIRECT_URL="postgresql://postgres:[PASSWORD]@db.xxxxx.supabase.co:5432/postgres"
DATABASE_URL="${SUPABASE_DIRECT_URL}"

# Supabase Auth (Required)
NEXT_PUBLIC_SUPABASE_URL="https://xxxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Local Dev (Required)
CACHE_PROVIDER="memory"
NODE_ENV="development"

# AI Provider (Add when ready)
# AI_PROVIDER="anthropic"
# ANTHROPIC_API_KEY="sk-ant-..."
```

### 5. Setup Database (5 min)

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Import subscription plans
npm run db:import-plans
```

### 6. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Verify Setup

- [ ] Can open http://localhost:3000
- [ ] "Sign in with Google" button works
- [ ] Can sign in with Google account
- [ ] Redirected to dashboard after login

## Add AI Provider Later

When ready to test diagram generation, add to `.env.local`:

**Anthropic (Recommended)**:
```bash
AI_PROVIDER="anthropic"
ANTHROPIC_API_KEY="sk-ant-api03-..."
ANTHROPIC_MODEL="claude-3-5-sonnet-20241022"
```

**OpenAI (Alternative)**:
```bash
AI_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o-mini"
```

Restart dev server after adding.

## Useful Commands

```bash
npm run dev                 # Start dev server
npm run build              # Build for production
npx prisma studio          # Browse database
npx prisma migrate deploy  # Run migrations
npm run db:import-plans    # Import subscription plans
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Database connection error | Check `SUPABASE_DIRECT_URL` and password encoding |
| Google OAuth error | Verify redirect URIs in Google Cloud Console |
| "DATABASE_URL not found" | Ensure `.env.local` is in project root |

## Need More Details?

See [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md) for:
- Step-by-step screenshots
- Detailed troubleshooting
- Environment variable explanations
- Common error solutions

## What About Prisma Accelerate?

**You don't need it for local development!** Just set:
```bash
DATABASE_URL="${SUPABASE_DIRECT_URL}"
```

Prisma Accelerate is only needed for production deployments with high traffic.

