# LLM Metadata Generation - Quick Setup Guide

Get started with AI-powered icon metadata generation in 5 minutes.

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- An API key (optional): **OpenAI** or **Anthropic** — provider is chosen by which key you set; fallback available without a key

## Step 1: Install Dependencies

```bash
npm install
```

This installs the Vercel AI SDK packages (`ai`, `@ai-sdk/anthropic`, `@ai-sdk/openai`) for OpenAI or Anthropic with structured output.

## Step 2: Get an API Key (Optional)

**Provider is chosen by which env var you set:**

- **OpenAI** (gpt-4o-mini): set `OPENAI_API_KEY` — get a key at https://platform.openai.com/api-keys
- **Anthropic** (claude-3-5-haiku): set `ANTHROPIC_API_KEY` or `CLAUDE_API_KEY` — get a key at https://console.anthropic.com/

If both are set, OpenAI is used. The system works without any key using rule-based fallbacks, but AI generation gives better results.

## Step 3: Set Environment Variable

### Option A: Export in Terminal (Temporary)

```bash
# Use OpenAI (e.g. to compare cost/quality)
export OPENAI_API_KEY="sk-your-key-here"

# Or use Anthropic
export ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

### Option B: Create .env.local File (Persistent)

Create a file `.env.local` in the project root:

```bash
# .env.local — use one of these to choose provider
OPENAI_API_KEY=sk-your-key-here
# ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Then load it before running scripts:

```bash
source .env.local
npm run import:terrastruct
```

### Option C: Add to Shell Profile (Permanent)

Add to `~/.zshrc` or `~/.bashrc`:

```bash
export ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

Then reload:

```bash
source ~/.zshrc  # or source ~/.bashrc
```

## Step 4: Test the Integration

Run the test script to verify everything works:

```bash
npm run test:llm
```

**Expected output with API key:**
```
🧪 Testing LLM Metadata Generation
============================================================
Provider: OpenAI (gpt-4o-mini)
============================================================

Test 1/5: PostgreSQL
------------------------------------------------------------
✓ Success (1234ms)
  Name: PostgreSQL
  Keywords (5):
    "postgresql", "postgres", "database", "db", "sql"
  Category (inferred): database

...

============================================================
Test Summary
============================================================
Total Tests: 5
Successful: 5
Fallback/Failed: 0

✅ Test complete!
```

**Expected output without API key:**
```
🧪 Testing LLM Metadata Generation
============================================================
Provider: None (fallback)
============================================================

Test 1/5: PostgreSQL
------------------------------------------------------------
✓ Success (5ms)
  Name: PostgreSQL
  Category: database
  Keywords (1):
    "postgresql"

...

💡 Tip: Set an API key to test AI generation:
   export OPENAI_API_KEY="your-key"   # or ANTHROPIC_API_KEY
```

## Step 5: Import Icons with AI Metadata

### Import Terrastruct Icons

```bash
# Make sure API key is set
export ANTHROPIC_API_KEY="sk-ant-your-key-here"

# Import icons with AI-generated metadata
npm run import:terrastruct
```

### Import Custom Icons

```bash
# Place your icons in public/icons/custom/
# Then run:
npm run import:custom
```

## Verify the Results

Check the generated metadata in:

```bash
# View Terrastruct icons
cat data/icons-terrastruct.json | head -50

# View custom icons
cat data/icons-custom.json | head -50
```

Look for rich keywords that go beyond just the icon name.

## Usage Comparison

### Without LLM (Fallback)

```json
{
  "name": "AWS Lambda",
  "keywords": ["aws", "lambda", "cloud", "hosting"],
  "category": "cloud"
}
```

### With LLM (AI-Enhanced)

```json
{
  "name": "AWS Lambda",
  "keywords": [
    "lambda",
    "aws",
    "serverless",
    "function",
    "cloud"
  ],
  "category": "cloud"
}
```

**Note**: Keywords are AI-generated, category is inferred from keywords using rule-based logic.

## Cost Estimation

- **Cost per icon**: ~$0.0015 (0.15 cents)
- **1,500 icons**: ~$2.25
- **Processing time**: 10-15 minutes

This is a **one-time cost** for initial import. Results are cached in JSON files.

## Troubleshooting

### "No ANTHROPIC_API_KEY found"

The system is using fallback generation. Set the API key to enable AI features:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

### "Failed to generate AI metadata"

Common causes:
1. Invalid API key
2. Network issues
3. Rate limiting

The system automatically falls back to rule-based generation.

### Low-Quality Keywords

If keywords are too basic even with API key:
1. Verify API key is correct
2. Check logs for "RAJA" prefix errors
3. Review prompts in `scripts/lib/prompts.ts`

## Advanced Configuration

### Change AI Model

Edit `scripts/lib/generate-metadata.ts`:

```typescript
const response = await client.messages.create({
  model: "claude-3-5-sonnet-20241022", // Change this
  // ...
});
```

Available models:
- `claude-3-5-sonnet-20241022` - Best balance (recommended)
- `claude-3-haiku-20240307` - Faster, cheaper
- `claude-3-opus-20240229` - Most accurate, expensive

### Adjust Temperature

```typescript
const response = await client.messages.create({
  temperature: 0.3, // 0.0 = deterministic, 1.0 = creative
  // ...
});
```

### Customize Prompts

Edit prompts in `scripts/lib/prompts.ts`:

```typescript
export const METADATA_GENERATION_SYSTEM_PROMPT = `
  Your custom prompt here...
`;
```

## Next Steps

1. ✅ Run test script to verify setup
2. ✅ Import your first icons with AI metadata
3. ✅ Review generated keywords in JSON files
4. 📚 Read [full documentation](./llm-metadata-generation.md)
5. 🔍 Test search functionality with enriched metadata

## Support

- **Full Documentation**: [llm-metadata-generation.md](./llm-metadata-generation.md)
- **API Documentation**: [api.md](./api.md)
- **Search Implementation**: [fuzzy-search-implementation.md](./fuzzy-search-implementation.md)

## Summary

✅ **With LLM**: Rich, searchable keywords - Better user experience  
⚠️ **Without LLM**: Basic keywords - Still functional, limited search quality  
💡 **Recommendation**: Use LLM for initial import, then use cached results
