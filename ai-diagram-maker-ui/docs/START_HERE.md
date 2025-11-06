# 🚀 START HERE - New Developer Guide

Welcome! This is your entry point to setting up the AI Diagram Maker for local development.

## ⚡ Quick Navigation

### I want to...

| Goal | Go To | Time |
|------|-------|------|
| **Set up as fast as possible** | [QUICKSTART.md](./QUICKSTART.md) | 30 min |
| **Understand every step thoroughly** | [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md) | 1 hour |
| **Track my setup progress** | [SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md) | 30-45 min |
| **Understand Prisma Accelerate** | [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md) | 10 min read |
| **See all documentation** | [DEVELOPER_ONBOARDING.md](./DEVELOPER_ONBOARDING.md) | 5 min |

## 📋 What You Need

Before you start, have these ready:

- [ ] **Email address** (for Supabase and Google Cloud)
- [ ] **15-20 minutes** for account creation
- [ ] **Node.js 18+** installed
- [ ] **Git** installed

All services are **FREE** for development!

## 🎯 Recommended Path for Most Developers

```mermaid
graph TD
    A[Start] --> B[Read QUICKSTART.md]
    B --> C[Create Supabase Account]
    C --> D[Create Google OAuth]
    D --> E[Copy .env.local Template]
    E --> F[Run Setup Commands]
    F --> G[Test Authentication]
    G --> H{Working?}
    H -->|Yes| I[Add AI Provider Later]
    H -->|No| J[Check LOCAL_DEV_SETUP.md Troubleshooting]
    J --> F
```

## 💡 Quick Decision Tree

### Do I need Prisma Accelerate?

```
Are you setting up for local development?
├─ Yes → ❌ NO, use SUPABASE_DIRECT_URL
└─ No → Is this for production?
    ├─ Yes → Do you have >1000 requests/min?
    │   ├─ Yes → ✅ YES, consider Prisma Accelerate
    │   └─ No → ❌ NO, use Supabase pooler
    └─ No → ❌ NO
```

See [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md) for details.

## 🔑 What Credentials You'll Need

| Service | What For | Sign Up At | Cost |
|---------|----------|------------|------|
| **Supabase** | Database + Auth | [supabase.com](https://supabase.com) | FREE |
| **Google Cloud** | OAuth Login | [console.cloud.google.com](https://console.cloud.google.com) | FREE |
| **Anthropic/OpenAI** | AI Diagrams (optional) | [anthropic.com](https://anthropic.com) / [openai.com](https://openai.com) | Pay per use |

## 🚀 Super Quick Start (5 commands)

If you already have all credentials:

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client
npx prisma generate

# 3. Run database migrations
npx prisma migrate deploy

# 4. Import subscription plans
npm run db:import-plans

# 5. Start development server
npm run dev
```

Then visit: http://localhost:3000

## 📖 Complete Setup Steps

1. **Accounts** (10 min)
   - Create Supabase account
   - Create Google Cloud account

2. **Database** (5 min)
   - Create Supabase project
   - Get connection strings

3. **OAuth** (10 min)
   - Create OAuth credentials in Google Cloud
   - Configure in Supabase

4. **Environment** (5 min)
   - Create `.env.local`
   - Add all credentials

5. **Database Setup** (5 min)
   - Run migrations
   - Import seed data

6. **Test** (5 min)
   - Start dev server
   - Test Google login

**Total Time: ~40 minutes**

## ❓ Common Questions

### "Is this setup complicated?"

Not at all! It's just:
1. Create 2 free accounts (Supabase, Google Cloud)
2. Copy some credentials to `.env.local`
3. Run 4 terminal commands
4. Done!

### "What if I get stuck?"

Every guide has a troubleshooting section. Most common issues:
- Forgot to URL-encode password → Add `%40` instead of `@`
- Wrong redirect URI → Check Google Cloud Console
- Missing env var → Check `.env.local` exists in project root

### "Do I need all the third-party services?"

No! Required for local dev:
- ✅ Supabase (database)
- ✅ Google OAuth (login)

Optional (skip for now):
- ❌ LemonSqueezy (payments)
- ❌ Loops (emails)
- ❌ Anthropic/OpenAI (you'll add this later)

### "Can I use my own database?"

Yes, but Supabase is recommended because:
- Free tier is generous
- Built-in auth saves time
- Easy to set up
- Good for production too

## 🎯 Success Checklist

You're done when you can:

- [ ] Visit http://localhost:3000
- [ ] See the login page
- [ ] Click "Sign in with Google"
- [ ] Successfully log in
- [ ] See the dashboard/workspace

## 📚 All Documentation Files

| File | Purpose |
|------|---------|
| [START_HERE.md](./START_HERE.md) | 👈 You are here - Quick navigation |
| [QUICKSTART.md](./QUICKSTART.md) | Speed-focused setup (30 min) |
| [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md) | Detailed guide with explanations |
| [SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md) | Printable progress tracker |
| [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md) | Database setup explained |
| [DEVELOPER_ONBOARDING.md](./DEVELOPER_ONBOARDING.md) | Complete documentation index |
| [README.md](./README.md) | Project overview |

## 🎬 Next Steps After Setup

1. **Configure AI Provider** (5 min)
   - Add Anthropic or OpenAI API key
   - Restart dev server

2. **Test Diagram Generation** (2 min)
   - Create new diagram
   - Enter a prompt
   - Watch the magic happen!

3. **Explore the Codebase**
   - `src/app/` - Next.js pages
   - `src/components/` - React components
   - `prisma/schema.prisma` - Database schema

4. **Start Contributing**
   - Pick an issue
   - Create a branch
   - Make your changes
   - Submit a PR

## 💪 You've Got This!

The setup is straightforward and well-documented. Pick your guide and start:

**→ Fast track**: [QUICKSTART.md](./QUICKSTART.md)  
**→ Detailed**: [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md)  
**→ Checklist**: [SETUP_CHECKLIST.md](./SETUP_CHECKLIST.md)

See you on the other side! 🚀

---

**Questions? Issues?** Check the Troubleshooting section in [LOCAL_DEV_SETUP.md](./LOCAL_DEV_SETUP.md)

