# Local Development Setup Guide

This guide will help you set up the AI Diagram Maker application on your local machine from scratch.

## Prerequisites

- Node.js 18+ installed
- npm or yarn installed
- Git installed
- A web browser

## Overview

This setup involves:
1. **Database Setup** with Supabase (free tier)
2. **Google OAuth** configuration (and optionally **GitHub** for “Sign in with GitHub”)
3. **Environment Variables** configuration
4. **Database Schema** creation via Prisma migrations
5. **Seed Data** import for subscription plans

**Note**: We'll skip Prisma Accelerate for local development and use direct Supabase connections instead.

---

## Part 1: Supabase Setup

### 1.1 Create a Supabase Account

1. Go to [https://supabase.com](https://supabase.com)
2. Click **"Start your project"** or **"Sign up"**
3. Sign up with GitHub (recommended) or email

### 1.2 Create a New Project

1. Click **"New Project"** in your Supabase dashboard
2. Fill in the project details:
   - **Name**: `ai-diagram-maker-dev` (or your preferred name)
   - **Database Password**: Create a strong password (save this!)
   - **Region**: Choose the closest region to you
   - **Pricing Plan**: Free (sufficient for development)
3. Click **"Create new project"**
4. Wait 2-3 minutes for the project to be provisioned

### 1.3 Get Your Supabase Credentials

Once your project is ready:

1. **Get API Credentials**:
   - Go to **Settings** → **API**
   - Copy the following values:
     - **Project URL** (e.g., `https://xxxxx.supabase.co`)
     - **anon/public key** (a long JWT token starting with `eyJ...`)

2. **Get Database Connection Strings**:
   - Go to **Settings** → **Database**
   - Scroll to **Connection string**
   - **For DATABASE_URL (Pooler - Transaction mode)**:
     - Select **"URI"** tab
     - Mode: **Transaction** (important for Prisma)
     - Copy the connection string
     - It looks like: `postgresql://postgres.xxxxx:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres`
     - Replace `[YOUR-PASSWORD]` with your actual database password
   
   - **For SUPABASE_DIRECT_URL (Direct connection)**:
     - Still in the **Connection string** section
     - Select **"URI"** tab
     - Mode: **Session** or use the direct connection
     - Copy the connection string
     - It looks like: `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres`
     - Replace `[YOUR-PASSWORD]` with your actual database password

> **Important**: 
> - The pooler URL (port 6543) is for runtime queries
> - The direct URL (port 5432) is for migrations
> - Always URL-encode special characters in passwords (e.g., `@` becomes `%40`, `#` becomes `%23`)

---

## Part 2: Google OAuth Setup

### 2.1 Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account
3. Click **"Select a project"** → **"New Project"**
4. Enter project name: `ai-diagram-maker-dev`
5. Click **"Create"**

### 2.2 Configure OAuth Consent Screen

1. In Google Cloud Console, go to **APIs & Services** → **OAuth consent screen**
2. Choose **"External"** user type
3. Click **"Create"**
4. Fill in the required information:
   - **App name**: `AI Diagram Maker (Dev)`
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **"Save and Continue"**
6. On **"Scopes"** page, click **"Save and Continue"** (no changes needed)
7. On **"Test users"** page, add your email as a test user
8. Click **"Save and Continue"**

### 2.3 Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **"Create Credentials"** → **"OAuth client ID"**
3. Choose **"Web application"**
4. Fill in:
   - **Name**: `AI Diagram Maker Local Dev`
   - **Authorized JavaScript origins**: `http://localhost:3000`
   - **Authorized redirect URIs**: Add the following:
     ```
     http://localhost:3000/api/auth/callback
     https://[YOUR-PROJECT-REF].supabase.co/auth/v1/callback
     ```
     (Replace `[YOUR-PROJECT-REF]` with your Supabase project reference from your Project URL)
5. Click **"Create"**
6. **Save your credentials**:
   - **Client ID** (looks like `xxxxx.apps.googleusercontent.com`)
   - **Client Secret** (a random string)

### 2.4 Configure Google Auth in Supabase

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Providers**
3. Find **"Google"** in the list and click to expand it
4. Toggle **"Enable Sign in with Google"** to ON
5. Fill in:
   - **Client ID**: Paste the Client ID from Google
   - **Client Secret**: Paste the Client Secret from Google
6. Click **"Save"**

### 2.5 GitHub OAuth (optional — “Sign in with GitHub”)

Use this if you want the GitHub button on the login page. It uses **Supabase’s GitHub provider** and a **GitHub OAuth App**. This is separate from **`GITHUB_APP_*`** environment variables, which power the GitHub **App** installation flow for private repositories and webhooks (see server code under `GITHUB_APP_ID` / `GITHUB_APP_PRIVATE_KEY`).

1. In GitHub, go to **Settings** → **Developer settings** → **OAuth Apps** → **New OAuth App**.
2. Fill in:
   - **Application name**: e.g. `AI Diagram Maker (Dev)`
   - **Homepage URL**: `http://localhost:3000` (or your deployed site URL)
   - **Authorization callback URL**: exactly  
     `https://[YOUR-PROJECT-REF].supabase.co/auth/v1/callback`  
     (use your Supabase project ref from **Settings** → **API** → Project URL — this is **not** your Next.js `/api/auth/callback` URL.)
3. After creating the app, copy the **Client ID** and generate a **Client secret**.
4. In Supabase: **Authentication** → **Providers** → **GitHub** → enable and paste **Client ID** and **Client Secret** → **Save**.
5. In Supabase: **Authentication** → **URL configuration**:
   - Add to **Redirect URLs** (allow list) every origin you use with OAuth, including:  
     `http://localhost:3000/api/auth/callback`  
     and your production URL, e.g. `https://yourdomain.com/api/auth/callback`  
     (This must match the `redirectTo` value the app passes to `signInWithOAuth`.)

---

## Part 3: Environment Variables Configuration

### 3.1 Create .env.local File

In your project root directory, create a `.env.local` file:

```bash
# =============================================================================
# DATABASE CONFIGURATION
# =============================================================================

# Supabase Database URL (Transaction pooler)
# Format: postgresql://postgres.xxxxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
SUPABASE_DATABASE_URL="postgresql://postgres.xxxxx:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres"

# Direct connection to the database (for migrations)
# Format: postgresql://postgres:[PASSWORD]@db.xxxxx.supabase.co:5432/postgres
SUPABASE_DIRECT_URL="postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres"

# Database URL - For local dev, use SUPABASE_DIRECT_URL (skip Prisma Accelerate)
# For production, you would use a Prisma Accelerate URL here
DATABASE_URL="${SUPABASE_DIRECT_URL}"

# =============================================================================
# SUPABASE AUTHENTICATION
# =============================================================================

# Get these from: https://supabase.com/dashboard/project/_/settings/api
NEXT_PUBLIC_SUPABASE_URL="https://xxxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."

# =============================================================================
# RATE LIMITING (Local Development)
# =============================================================================

# Use memory cache for local development (no Redis required)
CACHE_PROVIDER="memory"
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT=100

# =============================================================================
# AI PROVIDER CONFIGURATION
# =============================================================================

# NOTE: These will be provided by you separately
# Uncomment and fill in when ready:

# Choose between "anthropic" or "openai"
# AI_PROVIDER="anthropic"

# Anthropic Configuration
# ANTHROPIC_API_KEY="sk-ant-api03-..."
# ANTHROPIC_MODEL="claude-3-5-sonnet-20241022"

# OpenAI Configuration (alternative)
# OPENAI_API_KEY="sk-..."
# OPENAI_MODEL="gpt-4o-mini"

# Temperature (0.0 = deterministic, 1.0 = creative)
# AI_TEMPERATURE=0.0

# =============================================================================
# D2 DIAGRAM CONFIGURATION
# =============================================================================

# D2 Layout engine: 'dagre' or 'elk'
NEXT_PUBLIC_D2_LAYOUT="dagre"
D2_LAYOUT="dagre"

# D2 Theme (0-8, see D2 docs for theme options)
NEXT_PUBLIC_D2_THEME=0
D2_THEME=0

# D2 API Server (using the production MCP server)
D2_API_MCP_SERVER_URL="https://d2mcp-production.up.railway.app/mcp"

# =============================================================================
# APPLICATION CONFIGURATION
# =============================================================================

# Node environment
NODE_ENV="development"

# Pricing page URL
NEXT_PUBLIC_PRICING_PAGE_URL="/pricing"

# Maximum LLM retry attempts for D2 code generation
NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY=3

# =============================================================================
# OPTIONAL: THIRD-PARTY SERVICES (Skip for now)
# =============================================================================

# LemonSqueezy (Payment provider)
# LEMONSQUEEZY_API_KEY=""
# LEMONSQUEEZY_WEBHOOK_SECRET=""

# Loops (Email marketing)
# LOOPS_API_KEY=""

# Google Analytics
# NEXT_PUBLIC_GTM_ID=""

# Code2Prompt (Code analysis service)
# CODE2PROMPT_SERVER_URL=""
# CODE2PROMPT_SERVER_API_KEY=""
```

### 3.2 Replace Placeholder Values

Replace the following placeholders with your actual values:

1. **SUPABASE_DATABASE_URL**: Your Supabase pooler connection string (port 6543)
2. **SUPABASE_DIRECT_URL**: Your Supabase direct connection string (port 5432)
3. **NEXT_PUBLIC_SUPABASE_URL**: Your Supabase project URL
4. **NEXT_PUBLIC_SUPABASE_ANON_KEY**: Your Supabase anon/public key

**Example with actual values**:
```bash
SUPABASE_DATABASE_URL="postgresql://postgres.atmsbdkydgxipmaddqdz:MyP%40ssw0rd@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
SUPABASE_DIRECT_URL="postgresql://postgres:MyP%40ssw0rd@db.atmsbdkydgxipmaddqdz.supabase.co:5432/postgres"
DATABASE_URL="${SUPABASE_DIRECT_URL}"
NEXT_PUBLIC_SUPABASE_URL="https://atmsbdkydgxipmaddqdz.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

> **Security Reminder**: Never commit `.env.local` to version control!

---

## Part 4: Install Dependencies and Setup Database

### 4.1 Install Node Dependencies

```bash
npm install
```

This will install all required packages including Prisma, Supabase client, and other dependencies.

### 4.2 Generate Prisma Client

```bash
npx prisma generate
```

This generates the Prisma Client based on your schema.

### 4.3 Run Database Migrations

Apply all database migrations to create the schema:

```bash
npx prisma migrate deploy
```

This will create all the necessary tables in your Supabase database.

### 4.4 Verify Database Schema

You can verify the migration was successful:

```bash
npx prisma studio
```

This opens Prisma Studio in your browser at `http://localhost:5555` where you can browse your database.

---

## Part 5: Import Seed Data

### 5.1 Prepare CSV Import Scripts

We'll create simple scripts to import the subscription plan data.

#### Create: `scripts/import-subscription-plans.ts`

Create this file in the `scripts/` directory:

```typescript
#!/usr/bin/env tsx
import { PrismaClient } from "@prisma/client";
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface SubscriptionPlanRow {
  id: string;
  name: string;
  productId: string;
  price: string;
  createdAt: string;
  updatedAt: string;
}

interface PlanPropertyRow {
  id: string;
  planId: string;
  propertyName: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

function parseCSV<T>(filePath: string): T[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');
  
  return lines.slice(1).map(line => {
    const values = line.split(',');
    const obj: any = {};
    headers.forEach((header, index) => {
      obj[header] = values[index];
    });
    return obj as T;
  });
}

async function importSubscriptionPlans() {
  try {
    console.log("🌱 Starting subscription plans import from CSV...");

    // Read CSV files
    const plansFile = path.join(process.cwd(), 'scripts', 'SubscriptionPlan_rows_dev_nov_03.csv');
    const propertiesFile = path.join(process.cwd(), 'scripts', 'PlanProperty_rows_dev_oct_2.csv');

    console.log("📖 Reading CSV files...");
    const plans = parseCSV<SubscriptionPlanRow>(plansFile);
    const properties = parseCSV<PlanPropertyRow>(propertiesFile);

    console.log(`Found ${plans.length} plans and ${properties.length} properties`);

    // Clear existing data
    console.log("🧹 Cleaning existing subscription plans and properties...");
    await prisma.planProperty.deleteMany({});
    await prisma.subscriptionPlan.deleteMany({});

    // Import plans
    console.log("\n📦 Importing subscription plans...");
    for (const plan of plans) {
      console.log(`  Creating plan: ${plan.name} (${plan.productId})`);
      await prisma.subscriptionPlan.create({
        data: {
          id: plan.id,
          name: plan.name,
          productId: plan.productId,
          price: plan.price,
          createdAt: new Date(plan.createdAt),
          updatedAt: new Date(plan.updatedAt),
        }
      });
    }

    // Import properties
    console.log("\n🔧 Importing plan properties...");
    for (const property of properties) {
      console.log(`  Creating property: ${property.propertyName} = ${property.value} for plan ${property.planId.substring(0, 8)}...`);
      await prisma.planProperty.create({
        data: {
          id: property.id,
          planId: property.planId,
          propertyName: property.propertyName,
          value: property.value,
          createdAt: new Date(property.createdAt),
          updatedAt: new Date(property.updatedAt),
        }
      });
    }

    // Display imported data
    console.log("\n📊 Imported subscription plans:");
    const allPlans = await prisma.subscriptionPlan.findMany({
      include: {
        properties: true
      }
    });

    for (const plan of allPlans) {
      console.log(`\n📦 ${plan.name} (${plan.productId})`);
      console.log(`   Price: $${plan.price}`);
      console.log(`   Properties:`);
      for (const prop of plan.properties) {
        console.log(`     - ${prop.propertyName}: ${prop.value}`);
      }
    }

    console.log("\n🎉 Successfully imported subscription plans and properties!");

  } catch (error) {
    console.error("❌ Error importing subscription plans:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the import function
if (require.main === module) {
  importSubscriptionPlans()
    .then(() => {
      console.log("✨ Import completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Import failed:", error);
      process.exit(1);
    });
}

export { importSubscriptionPlans };
```

### 5.2 Run the Import Script

```bash
npx tsx scripts/import-subscription-plans.ts
```

You should see output indicating successful import of all subscription plans and their properties.

### 5.3 Verify the Import

You can verify the data was imported correctly:

1. **Using Prisma Studio**:
   ```bash
   npx prisma studio
   ```
   Navigate to the `SubscriptionPlan` and `PlanProperty` tables to see the data.

2. **Using Supabase Dashboard**:
   - Go to your Supabase project
   - Navigate to **Table Editor**
   - View the `SubscriptionPlan` and `PlanProperty` tables

---

## Part 6: Start the Application

### 6.1 Run Development Server

```bash
npm run dev
```

The application will start at `http://localhost:3000`

### 6.2 Test Google Authentication

1. Open `http://localhost:3000` in your browser
2. You should see the login page
3. Click **"Sign in with Google"**
4. Sign in with your Google account
5. You should be redirected back to the application

---

## Part 7: Troubleshooting

### Database Connection Issues

**Error**: "Can't reach database server"
- **Solution**: Verify your `SUPABASE_DIRECT_URL` is correct
- Check that your IP is not blocked by Supabase (Supabase allows all IPs by default)
- Ensure your database password is URL-encoded

**Error**: "SSL required"
- **Solution**: Add `?sslmode=require` to your connection string:
  ```
  postgresql://...postgres?sslmode=require
  ```

### Google OAuth Issues

**Error**: "redirect_uri_mismatch"
- **Solution**: Verify the redirect URI in Google Cloud Console exactly matches:
  ```
  http://localhost:3000/api/auth/callback
  https://[your-project].supabase.co/auth/v1/callback
  ```

**Error**: "Access blocked: This app's request is invalid"
- **Solution**: Make sure you've added yourself as a test user in Google Cloud Console

### Prisma Issues

**Error**: "Environment variable not found: DATABASE_URL"
- **Solution**: Ensure your `.env.local` file is in the project root and contains `DATABASE_URL`

**Error**: "Migration failed"
- **Solution**: Run `npx prisma migrate reset` to reset the database and reapply migrations
  - **Warning**: This will delete all data!

---

## Part 8: Next Steps

Once your local environment is set up:

### 8.1 Configure AI Provider

Add one of these to your `.env.local`:

**For Anthropic Claude**:
```bash
AI_PROVIDER="anthropic"
ANTHROPIC_API_KEY="sk-ant-api03-..."
ANTHROPIC_MODEL="claude-3-5-sonnet-20241022"
AI_TEMPERATURE=0.0
```

**For OpenAI**:
```bash
AI_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o-mini"
AI_TEMPERATURE=0.0
```

Restart your dev server after adding these variables.

### 8.2 Test Diagram Generation

1. Log in to the application
2. Create a new diagram
3. Enter a prompt like: "Create a simple microservices architecture diagram"
4. The AI should generate a D2 diagram based on your prompt

---

## Quick Reference

### Essential Commands

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Import seed data
npx tsx scripts/import-subscription-plans.ts

# Start development server
npm run dev

# Open Prisma Studio
npx prisma studio

# Reset database (⚠️ deletes all data)
npx prisma migrate reset
```

### Required Environment Variables (Minimum)

```bash
# Database
SUPABASE_DATABASE_URL="..."
SUPABASE_DIRECT_URL="..."
DATABASE_URL="${SUPABASE_DIRECT_URL}"

# Supabase Auth
NEXT_PUBLIC_SUPABASE_URL="..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."

# Basic Config
CACHE_PROVIDER="memory"
NODE_ENV="development"
```

---

## FAQ

### Do I need Prisma Accelerate for local development?

**No**. For local development, you can use the direct Supabase connection:
```bash
DATABASE_URL="${SUPABASE_DIRECT_URL}"
```

Prisma Accelerate is recommended only for high-traffic production deployments. For detailed information about when to use Prisma Accelerate, see [PRISMA_ACCELERATE_GUIDE.md](./PRISMA_ACCELERATE_GUIDE.md).

### Can I use a different database provider?

The application is designed for PostgreSQL. While you could use another PostgreSQL provider (like Railway, Neon, or local PostgreSQL), Supabase is recommended because it provides:
- Built-in authentication (Google OAuth)
- Free tier that's sufficient for development
- Easy management dashboard

### How do I add more test users?

In Google Cloud Console:
1. Go to **APIs & Services** → **OAuth consent screen**
2. Scroll to **Test users**
3. Click **"Add users"**
4. Add email addresses

### Where can I find the subscription plan IDs?

After importing the seed data:
- Run `npx prisma studio`
- Open the `SubscriptionPlan` table
- Note the IDs for use in your code

The default plans are:
- **Basic**: Free plan with limited credits
- **BetaUsers**: Beta user plan with higher limits
- **Plus Monthly/Yearly**: Paid plans
- **Max Monthly/Yearly**: Premium plans

---

## Support

If you encounter issues:

1. Check the **Troubleshooting** section above
2. Verify all environment variables are set correctly
3. Check the console for detailed error messages
4. Review Supabase dashboard for authentication issues

---

## Summary Checklist

- [ ] Supabase project created
- [ ] Database credentials obtained
- [ ] Google Cloud project created
- [ ] OAuth credentials created and configured in Supabase
- [ ] `.env.local` file created with all required variables
- [ ] Dependencies installed (`npm install`)
- [ ] Prisma client generated (`npx prisma generate`)
- [ ] Migrations applied (`npx prisma migrate deploy`)
- [ ] Seed data imported (`npx tsx scripts/import-subscription-plans.ts`)
- [ ] Development server started (`npm run dev`)
- [ ] Google authentication tested
- [ ] AI provider configured (optional but recommended)

**Congratulations!** Your local development environment is now ready. 🎉

