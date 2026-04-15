# Local Development Setup Checklist

Use this checklist to track your progress. For detailed instructions, see [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md).

## ☐ Part 1: Supabase Setup (10 minutes)

- [ ] Created Supabase account at [supabase.com](https://supabase.com)
- [ ] Created new project: `ai-diagram-maker-dev`
- [ ] Saved database password securely
- [ ] Copied **Project URL** from Settings → API
- [ ] Copied **anon key** from Settings → API
- [ ] Copied **Pooler URL** (port 6543) from Settings → Database → Connection string
- [ ] Copied **Direct URL** (port 5432) from Settings → Database → Connection string

## ☐ Part 2: Google OAuth Setup (10 minutes)

- [ ] Created Google Cloud project at [console.cloud.google.com](https://console.cloud.google.com)
- [ ] Configured OAuth consent screen
- [ ] Added yourself as test user
- [ ] Created OAuth 2.0 Client ID (Web application)
- [ ] Added authorized redirect URIs:
  - [ ] `http://localhost:3000/api/auth/callback`
  - [ ] `https://[YOUR-PROJECT].supabase.co/auth/v1/callback`
- [ ] Copied **Client ID**
- [ ] Copied **Client Secret**
- [ ] Configured Google provider in Supabase (Authentication → Providers → Google)

## ☐ Part 2b: GitHub OAuth (optional — ~5 minutes)

Skip unless you need “Sign in with GitHub.” This is **not** the same as `GITHUB_APP_*` (those are for repo installation / private GitHub App access). Details: [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md) §2.5.

- [ ] Created a **GitHub OAuth App** (Developer settings → OAuth Apps) with callback `https://[YOUR-PROJECT].supabase.co/auth/v1/callback`
- [ ] Enabled **GitHub** in Supabase (Authentication → Providers → GitHub) with Client ID and secret
- [ ] Added **Redirect URLs** in Supabase URL configuration: `http://localhost:3000/api/auth/callback` (and production callback if applicable)

## ☐ Part 3: Environment Configuration (5 minutes)

- [ ] Created `.env.local` file in project root
- [ ] Added `SUPABASE_DATABASE_URL` (pooler, port 6543)
- [ ] Added `SUPABASE_DIRECT_URL` (direct, port 5432)
- [ ] Added `DATABASE_URL="${SUPABASE_DIRECT_URL}"`
- [ ] Added `NEXT_PUBLIC_SUPABASE_URL`
- [ ] Added `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Added `CACHE_PROVIDER="memory"`
- [ ] Added `NODE_ENV="development"`
- [ ] Verified all passwords are URL-encoded

## ☐ Part 4: Install Dependencies (3 minutes)

```bash
npm install
```

- [ ] Dependencies installed successfully
- [ ] No critical errors in console

## ☐ Part 5: Database Setup (5 minutes)

```bash
npx prisma generate
```
- [ ] Prisma client generated successfully

```bash
npx prisma migrate deploy
```
- [ ] All migrations applied successfully
- [ ] Database tables created in Supabase

```bash
npm run db:import-plans
```
- [ ] Subscription plans imported successfully
- [ ] Plan properties imported successfully

## ☐ Part 6: Verify Database (Optional)

```bash
npx prisma studio
```
- [ ] Prisma Studio opens at http://localhost:5555
- [ ] Can see `SubscriptionPlan` table with 6 records
- [ ] Can see `PlanProperty` table with 13 records
- [ ] Can see all other tables (Users, Workspace, Diagram, etc.)

## ☐ Part 7: Start Development Server (1 minute)

```bash
npm run dev
```
- [ ] Server starts successfully
- [ ] No critical errors in console
- [ ] Can access http://localhost:3000

## ☐ Part 8: Test Authentication (2 minutes)

- [ ] Login page loads at http://localhost:3000
- [ ] "Sign in with Google" button is visible
- [ ] Click "Sign in with Google" works
- [ ] Google OAuth consent screen appears
- [ ] Can sign in with Google account
- [ ] Redirected back to application
- [ ] User profile/dashboard loads successfully

## ☐ Part 9: Configure AI Provider (When Ready)

**Choose ONE:**

### Option A: Anthropic (Recommended)
- [ ] Added `AI_PROVIDER="anthropic"` to `.env.local`
- [ ] Added `ANTHROPIC_API_KEY` to `.env.local`
- [ ] Added `ANTHROPIC_MODEL="claude-3-5-sonnet-20241022"` to `.env.local`
- [ ] Restarted dev server

### Option B: OpenAI
- [ ] Added `AI_PROVIDER="openai"` to `.env.local`
- [ ] Added `OPENAI_API_KEY` to `.env.local`
- [ ] Added `OPENAI_MODEL="gpt-4o-mini"` to `.env.local`
- [ ] Restarted dev server

## ☐ Part 10: Test Diagram Generation (When AI Configured)

- [ ] Created new diagram
- [ ] Entered test prompt: "Create a simple microservices architecture diagram"
- [ ] AI generates D2 code
- [ ] Diagram renders successfully
- [ ] Can edit and regenerate diagram

## Troubleshooting

If you encounter issues, check:

- [ ] All environment variables are spelled correctly
- [ ] Database passwords are URL-encoded (special chars like `@` → `%40`)
- [ ] Google OAuth redirect URIs match exactly
- [ ] Supabase project is in "Active" status
- [ ] No typos in connection strings
- [ ] `.env.local` is in project root (not in subdirectory)

## Summary

**Required Credentials:**

| Service | What You Need | Where to Get It |
|---------|---------------|-----------------|
| Supabase | Project URL, Anon Key, DB URLs | supabase.com → Settings |
| Google OAuth | Client ID, Client Secret | console.cloud.google.com → Credentials |
| AI Provider | API Key | anthropic.com or openai.com |

**Files to Create:**

- `.env.local` (in project root)

**Commands to Run:**

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:import-plans
npm run dev
```

## Need Help?

- **Quick answers**: [QUICKSTART.md](./QUICKSTART.md)
- **Detailed guide**: [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md)
- **Troubleshooting**: See "Part 7: Troubleshooting" in LOCAL_DEV_SETUP.md

---

**Estimated Total Time**: 30-40 minutes

**Status**: 
- [ ] Setup incomplete
- [ ] Setup complete, authentication works
- [ ] Setup complete, AI provider configured
- [ ] Setup complete, tested diagram generation

**Date Completed**: _______________

