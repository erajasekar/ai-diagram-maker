# LLM Metadata Generation

This document explains the AI-powered metadata generation system for icon imports.

## Overview

The icon import system uses an LLM (OpenAI or Anthropic, via Vercel AI SDK) to generate rich, searchable metadata for icons. The provider is chosen by which API key is set. This includes:
- **Keywords**: 3-6 high-quality search terms including synonyms, abbreviations, and related concepts (AI-generated)
- **Suggested Names**: Clean, human-readable icon names (AI-generated)
- **Categories**: Intelligent categorization inferred from keywords using rule-based logic

## Architecture

### Components

1. **Prompts Module** (`scripts/lib/prompts.ts`)
   - Centralized location for all AI prompts
   - System prompt focuses on keyword generation for search optimization
   - User prompt builder adds context (URL, source, category hints)

2. **Metadata Generator** (`scripts/lib/generate-metadata.ts`)
   - **OpenAI** (gpt-4o-mini) or **Anthropic** (claude-3-5-haiku) via Vercel AI SDK; provider chosen by `OPENAI_API_KEY` vs `ANTHROPIC_API_KEY`/`CLAUDE_API_KEY`
   - **Structured output** with Zod schema (3-6 keywords)
   - Graceful fallback to heuristic generation if API unavailable
   - Category inference from generated keywords using rule-based logic

3. **Import Scripts**
   - `import-terrastruct.ts`: Terrastruct icon imports
   - `import-custom.ts`: Custom icon imports
   - Both pass rich context to the metadata generator

### Fallback System

The system uses a **hybrid approach**:

```
┌─────────────────────────────────────────┐
│  generateMetadataWithAI(iconName)       │
└─────────────────┬───────────────────────┘
                  │
                  ├── API Key Available?
                  │   ├── Yes → Call Claude API
                  │   │         ├── Success → Return AI metadata
                  │   │         └── Error → Use fallback
                  │   │
                  │   └── No → Use fallback
                  │
                  ▼
     ┌────────────────────────────┐
     │  generateMetadataFallback   │
     │  (Rule-based heuristics)    │
     └────────────────────────────┘
```

**Benefits:**
- ✅ Always works, even without API key
- ✅ Zero downtime if API fails
- ✅ Consistent fallback for testing

## Setup

### 1. Install Dependencies

```bash
npm install ai @ai-sdk/anthropic
```

The Vercel AI SDK provides structured output with Zod schemas for type-safe AI responses.

### 2. Configure API Key and Provider

The provider is chosen by **which API key is set** (no config file needed):

| Set this env var | Provider | Default model |
|------------------|----------|----------------|
| `OPENAI_API_KEY` | OpenAI | gpt-4o-mini |
| `ANTHROPIC_API_KEY` or `CLAUDE_API_KEY` | Anthropic | claude-3-5-haiku |

If **both** are set, **OpenAI is used** (so set only the one you want).

```bash
# Use OpenAI (GPT-4o mini) — e.g. in .env.local
export OPENAI_API_KEY="sk-your-key"

# Or use Anthropic (Claude 3.5 Haiku)
export ANTHROPIC_API_KEY="sk-ant-your-key"
# or
export CLAUDE_API_KEY="sk-ant-your-key"
```

- OpenAI key: https://platform.openai.com/api-keys  
- Anthropic key: https://console.anthropic.com/

### 3. Model Override (Optional)

To use a different model for the chosen provider, set:

```bash
# When using Anthropic (e.g. Sonnet for higher quality)
export METADATA_LLM_MODEL="claude-sonnet-4-5-20250929"

# When using OpenAI (e.g. gpt-4o for higher quality)
export METADATA_LLM_MODEL="gpt-4o"
```

Leave unset to use the default for that provider (`gpt-4o-mini` or `claude-3-5-haiku`).

### 4. Cost comparison (Haiku vs GPT-4o mini vs Gemini Flash)

Approximate **per-million-token** API pricing (input / output). Check each provider’s pricing page for current numbers.

| Model | Provider | Input (per 1M tokens) | Output (per 1M tokens) | Relative cost |
|-------|----------|------------------------|------------------------|---------------|
| **GPT-4o mini** | OpenAI | ~$0.15 | ~$0.60 | **Cheapest** |
| **Gemini 2.0 Flash** | Google | ~$0.075–0.30 | ~$0.30–0.90 | **Very low** (Flash-Lite lowest) |
| **Claude 3.5 Haiku** | Anthropic | ~$0.80 | ~$4.00 | Low (default in this project) |

**Rough cost for this use case** (one icon ≈ 400 input + 80 output tokens):

- **GPT-4o mini**: ~\$0.0001 per icon → **~\$0.10 per 1,000 icons**
- **Gemini 2.0 Flash**: ~\$0.00005–0.0001 per icon → **~\$0.05–0.10 per 1,000 icons**
- **Claude 3.5 Haiku**: ~\$0.0007 per icon → **~\$0.70 per 1,000 icons**

The project supports **OpenAI (gpt-4o-mini)** and **Anthropic (claude-3-5-haiku)**; set `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` to choose. Gemini is not yet supported.

### 5. Run Import Scripts

```bash
# Import Terrastruct icons with AI metadata
npm run import:terrastruct

# Import custom icons with AI metadata
npm run import:custom
```

## Prompt Engineering

### System Prompt

Located in `scripts/lib/prompts.ts`:

```typescript
export const METADATA_GENERATION_SYSTEM_PROMPT = `...`
```

**Key characteristics:**
- Focuses on searchable keyword generation for Fuse.js
- Specifies 3-6 high-quality keywords
- Emphasizes technical terms, abbreviations, and related concepts
- No JSON format needed (uses structured output with Zod)
- Categories are inferred from keywords, not generated by AI

### User Prompt

Built dynamically with context:

```typescript
buildMetadataGenerationPrompt(iconName, {
  url: "https://icons.terrastruct.com/aws/compute/lambda.svg",
  source: "terrastruct",
  existingCategory: "cloud",
})
```

**Context helps Claude generate better metadata:**
- URL path hints at icon purpose
- Source indicates icon style/quality
- Existing category provides categorization hint

## Examples

### Example 1: Database Icon

**Input:**
```
Icon Name: PostgreSQL
Context:
  - URL: https://icons.terrastruct.com/dev/postgresql.svg
  - Source: terrastruct
  - Category: database
```

**Claude Output (via Vercel AI SDK structured output):**
```json
{
  "keywords": [
    "postgresql",
    "postgres",
    "database",
    "db",
    "sql"
  ],
  "suggestedName": "PostgreSQL"
}
```

**Category**: `database` (inferred from keywords)

**Fallback Output:**
```json
{
  "keywords": ["postgresql"],
  "category": "database",
  "suggestedName": "PostgreSQL"
}
```

### Example 2: Cloud Service

**Input:**
```
Icon Name: AWS Lambda
Context:
  - URL: https://icons.terrastruct.com/aws/Compute/AWS-Lambda.svg
  - Source: terrastruct
  - Category: cloud
  - Subcategory: aws-compute
```

**Claude Output (via Vercel AI SDK structured output):**
```json
{
  "keywords": [
    "lambda",
    "aws",
    "serverless",
    "function",
    "cloud"
  ],
  "suggestedName": "AWS Lambda"
}
```

**Category**: `cloud` (inferred from keywords)

**Fallback Output:**
```json
{
  "keywords": ["aws", "lambda", "cloud", "hosting"],
  "category": "cloud",
  "suggestedName": "AWS Lambda"
}
```

## Cost Analysis

### Pricing (as of 2026)

- **Model**: Claude 3.5 Sonnet (claude-3-5-sonnet-20241022)
- **Input**: ~$3.00 per million tokens
- **Output**: ~$15.00 per million tokens

### Cost per Icon

Average token usage per icon:
- System prompt: ~300 tokens (reused)
- User prompt: ~50 tokens
- Output: ~100 tokens

**Cost per icon**: ~$0.0015 (0.15 cents)

### Batch Processing

For 1,500 icons:
- Total cost: ~$2.25
- Processing time: ~10-15 minutes (with rate limiting)

**Cost-effective for:**
- Initial import of large icon sets
- Periodic updates to icon metadata
- High-quality search experience requirements

## Configuration

### Model Selection

Adjust in `generate-metadata.ts`:

```typescript
const result = await generateObject({
  model: anthropic("claude-3-5-sonnet-20241022"), // Change model here
  schema: KeywordGenerationSchema,
  temperature: 0.3, // Lower = more consistent
  // ...
});
```

**Available models:**
- `claude-3-5-sonnet-20241022` (recommended): Best quality/cost balance
- `claude-3-haiku-20240307`: Faster, cheaper, less accurate
- `claude-3-opus-20240229`: Most accurate, expensive

### Structured Output Schema

Keywords are validated using Zod schema:

```typescript
const KeywordGenerationSchema = z.object({
  keywords: z
    .array(z.string().min(2).max(30))
    .min(3)
    .max(6)
    .describe("3-6 searchable keywords for finding this icon"),
  suggestedName: z
    .string()
    .describe("Clean, human-readable name for the icon"),
});
```

This ensures type safety and consistent output format.

### Temperature

- `0.0-0.3`: Consistent, predictable results (recommended)
- `0.4-0.7`: More creative variations
- `0.8-1.0`: High variability (not recommended)

## Monitoring

### Success Logging

```
RAJA: Successfully generated metadata for "AWS Lambda"
  Keywords: 10 generated
  Category: cloud
```

### Error Logging

```
RAJA: Failed to generate AI metadata for "icon-name": API timeout
  → Using fallback metadata generation
```

### Debug Mode

Set environment variable:

```bash
DEBUG=anthropic:* npm run import:terrastruct
```

## Best Practices

### 1. Run Once, Cache Results

AI metadata generation is a **one-time enrichment** process:
- Run during initial icon import
- Store results in JSON files (`data/icons-terrastruct.json`)
- Don't regenerate on every search

### 2. Manual Overrides

For critical icons, use manual overrides:

**File**: `data/metadata-overrides.json`

```json
{
  "terrastruct-postgres-7f3a91": {
    "name": "PostgreSQL Database",
    "keywords": ["postgres", "postgresql", "database", "sql"],
    "category": "database"
  }
}
```

### 3. Rate Limiting

Add delays between API calls if needed:

```typescript
// Add after each API call in import scripts
await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
```

### 4. Batch Processing

For large imports (1000+ icons):
- Process in batches of 100-200
- Save progress incrementally
- Handle API errors gracefully

## Troubleshooting

### Issue: "No ANTHROPIC_API_KEY found"

**Solution**: Set environment variable before running:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
npm run import:terrastruct
```

### Issue: API Rate Limiting

**Error**: `429 Too Many Requests`

**Solution**: Add delays between requests:

```typescript
await new Promise(resolve => setTimeout(resolve, 200));
```

### Issue: Invalid JSON Response

**Error**: `RAJA: Unexpected response type from Claude API`

**Solution**: System automatically falls back to heuristic generation. Check:
1. Prompt format in `prompts.ts`
2. JSON parsing in `generate-metadata.ts`

### Issue: Poor Quality Keywords

**Solution**:
1. Improve prompts in `prompts.ts`
2. Add more context to API calls
3. Use manual overrides for critical icons

## Future Enhancements

### 1. Batch API Calls

Process multiple icons per API call:
- Reduce API overhead
- Lower costs (~50% reduction)
- Faster processing

### 2. Embedding-Based Search

Use Claude to generate embeddings:
- Semantic search capabilities
- "Find similar icons" feature
- Visual similarity matching

### 3. Image Analysis

For icons without good names:
- Send SVG/image to Claude's vision API
- Generate metadata from visual content
- More accurate categorization

### 4. Keyword Quality Scoring

Evaluate keyword relevance:
- Remove low-quality keywords
- Rank by importance
- Weight in search algorithm

## Related Documentation

- [Fuzzy Search Implementation](./fuzzy-search-implementation.md)
- [Category/Subcategory System](./category-subcategory-implementation.md)
- [API Documentation](./api.md)
