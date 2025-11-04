# Developer Onboarding Guide

Welcome to the AI Diagram Maker project! This guide will help you get started quickly.

## 📚 Documentation Index

We've created several guides to help you set up and understand the project:

### For First-Time Setup

1. **[QUICKSTART.md](./QUICKSTART.md)** ⚡
   - Quick 30-minute setup guide
   - Perfect if you want to get up and running fast
   - Minimal explanations, maximum action

2. **[LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md)** 📖
   - Comprehensive step-by-step guide
   - Detailed explanations for each step
   - Troubleshooting section
   - FAQ section
   - Perfect for first-time setup

3. **[SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md)** ✅
   - Printable checklist
   - Track your progress
   - Quick reference

### Technical References

4. **[PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md)** 🚀
   - Do you need Prisma Accelerate? (Spoiler: Not for local dev!)
   - When to use it
   - How to set it up
   - Cost comparison

5. **[README.md](./README.md)** 📄
   - Project overview
   - Features
   - Architecture
   - Quick installation (if already configured)

## 🎯 Choose Your Path

### Path A: "I Want to Start Coding ASAP"

```bash
# 1. Follow QUICKSTART.md (30 min)
# 2. Copy environment variables
# 3. Run these commands:

npm install
npx prisma generate
npx prisma migrate deploy
npm run db:import-plans
npm run dev
```

**Time**: ~30 minutes

### Path B: "I Want to Understand Everything"

1. Read [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md) thoroughly
2. Use [SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md) to track progress
3. Read [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md) to understand database setup
4. Set up your environment step by step

**Time**: ~1 hour (with reading)

### Path C: "I'm Experienced, Just Show Me the Credentials"

**You Need:**
- Supabase account → Get DB URL, Direct URL, Project URL, Anon Key
- Google Cloud project → Get OAuth Client ID and Secret
- AI API key (Anthropic or OpenAI)

**Create `.env.local`:**
```bash
DATABASE_URL="${SUPABASE_DIRECT_URL}"
NEXT_PUBLIC_SUPABASE_URL="..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
# ... see QUICKSTART.md for full template
```

**Run:**
```bash
npm install && npx prisma generate && npx prisma migrate deploy && npm run db:import-plans && npm run dev
```

**Time**: ~15 minutes (if you know what you're doing)

## 🛠️ What You'll Set Up

### 1. Database (Supabase)
- Free PostgreSQL database
- Built-in authentication
- Connection pooling
- Easy management dashboard

### 2. Authentication (Google OAuth)
- Google Cloud OAuth 2.0
- Configured through Supabase
- No custom auth code needed

### 3. Environment Variables
- Database connections
- API keys
- Feature flags
- Service configurations

### 4. Database Schema
- Run Prisma migrations
- Import subscription plans
- Seed initial data

## 📋 Minimum Requirements

To run the application locally, you need:

| Requirement | Purpose | Cost |
|-------------|---------|------|
| Supabase Account | Database + Auth | Free |
| Google Cloud Account | OAuth Login | Free |
| Node.js 18+ | Runtime | Free |
| Git | Version Control | Free |

**Optional** (for full functionality):
- Anthropic or OpenAI API Key (for AI diagram generation)

## 🎓 Technology Stack Overview

### Frontend
- **Next.js 15** - React framework with App Router
- **React 19** - UI library
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Radix UI** - Accessible primitives

### Backend
- **Supabase** - PostgreSQL database + authentication
- **Prisma** - ORM and migrations
- **Vercel AI SDK** - AI integrations
- **Anthropic Claude / OpenAI** - LLM providers

### Diagram Generation
- **D2** - Diagram language
- **D2 MCP Server** - Diagram compilation service

## 🔐 Security Notes

### What NOT to Commit

Never commit to Git:
- `.env.local` - Your local environment variables
- `.env` - Production environment variables
- Any file containing API keys or secrets

These are already in `.gitignore`, but be aware!

### Password Encoding

When adding database passwords to environment variables:
- URL-encode special characters
- `@` → `%40`
- `#` → `%23`
- `$` → `%24`
- `/` → `%2F`

Example:
```bash
# Password: MyP@ss#123
# Encoded:  MyP%40ss%23123
```

## 🚀 After Setup

Once you have the application running:

### 1. Test Authentication
- Visit http://localhost:3000
- Click "Sign in with Google"
- Verify you can log in

### 2. Configure AI Provider
Add to `.env.local`:

```bash
AI_PROVIDER="anthropic"
ANTHROPIC_API_KEY="sk-ant-..."
```

Restart the dev server.

### 3. Test Diagram Generation
- Create a new diagram
- Enter prompt: "Create a simple microservices architecture"
- Verify the AI generates a D2 diagram

### 4. Explore the Codebase

Key directories:
```
src/
├── app/              # Next.js app router pages
├── components/       # React components
├── lib/             # Utilities and configuration
├── prisma/          # Database functions
└── code2prompt-api-client/ # Code analysis client

prisma/
├── schema.prisma    # Database schema
└── migrations/      # Database migrations

scripts/
├── import-subscription-plans.ts  # CSV import script
└── seed-subscription-plans.ts    # Alternative seed script
```

## 📞 Getting Help

### Common Issues

| Issue | See |
|-------|-----|
| Database connection fails | LOCAL_DEV_SETUP.md → Part 7: Troubleshooting |
| Google OAuth fails | LOCAL_DEV_SETUP.md → Part 2.4 |
| Prisma errors | LOCAL_DEV_SETUP.md → Part 7: Troubleshooting |
| Should I use Accelerate? | PRISMA_ACCELERATE_GUIDE.md |

### Documentation Priority

When stuck, check in this order:
1. [SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md) - Did I miss a step?
2. [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md) - Troubleshooting section
3. [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md) - Database issues
4. Console logs - What does the error say?

## 🎉 Success Criteria

You've successfully set up the project when:

- [ ] ✅ Development server runs at http://localhost:3000
- [ ] ✅ Google authentication works
- [ ] ✅ You can create a workspace
- [ ] ✅ AI provider is configured (optional but recommended)
- [ ] ✅ You can generate a diagram (requires AI provider)

## 🚦 Next Steps After Setup

### Learn the Architecture

Read about:
- Credit system (see `COST_BASED_CREDIT_IMPLEMENTATION.md`)
- Token tracking (see `TOKEN_USAGE_TRACKING.md`)
- API design (see `API_STRUCTURE_GUIDE.md`)

### Start Contributing

1. Pick a feature or bug
2. Create a feature branch
3. Make your changes
4. Test locally
5. Submit a pull request

### Understand the Business Logic

Key concepts:
- **Workspaces**: Users can create multiple workspaces
- **Diagrams**: Each diagram has multiple revisions
- **Credits**: AI operations consume credits
- **Subscription Plans**: Different plans have different limits

## 📊 Development Workflow

### Daily Development

```bash
# Start dev server
npm run dev

# Open Prisma Studio (database browser)
npx prisma studio

# Run migrations
npx prisma migrate deploy

# Validate config
npm run validate-config
```

### Database Changes

```bash
# Create a new migration
npm run db:create-migration

# Apply migrations
npm run db:run-migration

# Reset database (⚠️ deletes all data)
npx prisma migrate reset
```

### Helpful Commands

```bash
# Type checking
npx tsc --noEmit

# Linting
npm run lint

# Build for production
npm run build

# Run production build locally
npm start
```

## 🎯 Summary

You're now ready to start developing! Remember:

1. **For Setup**: Use [QUICKSTART.md](./QUICKSTART.md) or [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md)
2. **For Database Questions**: See [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md)
3. **For Tracking Progress**: Use [SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md)
4. **For Quick Reference**: This file!

Happy coding! 🚀

---

**Questions?** Check the documentation files listed above or review the error messages carefully - they often contain helpful information.

**Estimated Setup Time**: 30-60 minutes (depending on your experience level)

