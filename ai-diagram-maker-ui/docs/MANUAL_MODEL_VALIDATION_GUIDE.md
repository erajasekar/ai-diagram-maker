# Manual Model Validation Guide (4 Models)

This guide explains how to manually validate model configuration end-to-end:

1. Get required `.env` values
2. Set provider + model env variables
3. Restart app
4. Test in UI
5. Confirm credits/tokens behavior

Use this for the following models:

- Claude Sonnet (`claude-sonnet-4-6-20250929`)
- Claude Haiku (`claude-haiku-4-5-20251001`)
- GPT 5.1 (`gpt-5.1`)
- GPT 5 mini (`gpt-5-mini`)

---

## 1) Prerequisites

- App code is running locally from `ai-diagram-maker-ui`
- You can open and edit `.env` in `ai-diagram-maker-ui/.env`
- You have valid API access:
  - Anthropic key for Claude models
  - OpenAI key with active billing/quota for GPT models

---

## 2) Env Variables You Need

Main variables used by the app:

- `AI_PROVIDER` -> `anthropic` or `openai`
- `ANTHROPIC_API_KEY`
- `ANTHROPIC_MODEL`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `AI_TEMPERATURE` (recommended `0` for stable testing)

Code2Prompt flow variables (keep aligned with main provider/model while testing):

- `CODE2PROMPT_AI_PROVIDER`
- `CODE2PROMPT_ANTHROPIC_MODEL`
- `CODE2PROMPT_OPENAI_MODEL`

---

## 3) Where to Get Values

### Anthropic values

- `ANTHROPIC_API_KEY`: from Anthropic Console API Keys page
- `ANTHROPIC_MODEL`: model ID you want to test
  - Sonnet test ID: `claude-sonnet-4-6-20250929`
  - Haiku test ID: `claude-haiku-4-5-20251001`

### OpenAI values

- `OPENAI_API_KEY`: from OpenAI platform API Keys page
- `OPENAI_MODEL`: model ID you want to test
  - GPT 5.1: `gpt-5.1`
  - GPT 5 mini: `gpt-5-mini`

If a model returns `model_not_found`, verify exact model ID in your OpenAI account and replace `OPENAI_MODEL`.
If requests return `insufficient_quota`, billing/quota must be enabled before UI checks can pass.

---

## 4) Pricing Config for These 4 Models (Used for Credit Calculation)

Set pricing in `ai-diagram-maker-ui/src/lib/pricing/model-pricing.ts` for all 4 test models.

Use the following values (USD per 1M tokens):


| Model               | Input | Output | Cached Input (cache read) | Cache Write 5m | Cache Write 1h |
| ------------------- | ----- | ------ | ------------------------- | -------------- | -------------- |
| `claude-sonnet-4.6` | 3.00  | 15.00  | 0.30                      | 3.75           | 6.00           |
| `claude-haiku-4.5`  | 1.00  | 5.00   | 0.10                      | 1.25           | 2.00           |
| `gpt-5.1`           | 1.25  | 10.00  | 0.13                      | -              | -              |
| `gpt-5-mini`        | 0.25  | 2.00   | 0.03                      | -              | -              |


Note:

- Sonnet 4.6 and Sonnet 4.5 use the same pricing, so replacing Sonnet 4.5 with Sonnet 4.6 does not change per-token cost.
- OpenAI models in this setup use input/output/cached-input pricing; cache write fields are not used.

---

## 5) Base Manual Test Workflow (Repeat Per Model)

1. Update `ai-diagram-maker-ui/.env` with provider + model for the target model.
2. Save `.env`.
3. Restart the dev server (`npm run dev`) so env changes are loaded.
4. Open the app UI.
5. Generate a diagram with a fixed prompt (same prompt for all models).
6. Confirm expected UI behavior:
  - Request completes
  - Diagram is rendered
  - No provider/model error toast
7. Confirm server behavior:
  - No model/auth/quota error in terminal logs
8. Confirm credit behavior:
  - Credits decrease after successful generation
  - Usage metadata is present (tokens/model in stored conversation data)

Use one consistent test prompt for comparison, for example:

- `Create a flowchart for user login with OAuth and fallback password flow.`

---

## 6) Model-by-Model .env Templates

Replace only the relevant block in `.env` each time.

### A) Claude Sonnet (baseline)

```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=<your_anthropic_key>
ANTHROPIC_MODEL=claude-sonnet-4-6

CODE2PROMPT_AI_PROVIDER=anthropic
CODE2PROMPT_ANTHROPIC_MODEL=claude-sonnet-4-6
```

Expected result:

- Should generate successfully (baseline model)
- Credits should deduct normally

---

### B) Claude Haiku

```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=<your_anthropic_key>
ANTHROPIC_MODEL=claude-haiku-4-5-20251001

CODE2PROMPT_AI_PROVIDER=anthropic
CODE2PROMPT_ANTHROPIC_MODEL=claude-haiku-4-5-20251001
```

Expected result:

- Should generate successfully if key has model access
- Credits should deduct (usually lower cost profile than Sonnet)

---

### C) GPT 5.1

```env
AI_PROVIDER=openai
OPENAI_API_KEY=<your_openai_key>
OPENAI_MODEL=gpt-5.1

CODE2PROMPT_AI_PROVIDER=openai
CODE2PROMPT_OPENAI_MODEL=gpt-5.1
```

Expected result:

- If quota/billing active: generation should succeed
- If quota missing: `insufficient_quota` errors

---

### D) GPT 5 mini

```env
AI_PROVIDER=openai
OPENAI_API_KEY=<your_openai_key>
OPENAI_MODEL=gpt-5-mini

CODE2PROMPT_AI_PROVIDER=openai
CODE2PROMPT_OPENAI_MODEL=gpt-5-mini
```

Expected result:

- If model ID is valid + quota active: generation should succeed
- If ID invalid: `model_not_found`
- If quota missing: `insufficient_quota`

---

## 7) UI Validation Checklist (Per Model)

Run this checklist each time:

- `.env` updated correctly
- Dev server restarted
- Same prompt used as previous run
- Diagram generated in UI
- No provider auth/model/quota error in terminal
- Credits reduced after success
- Model used is stored correctly in conversation metadata/logs

Record results in a simple table:


| Model                      | Provider  | Env Loaded | UI Generate | Error             | Credits Deducted | Notes |
| -------------------------- | --------- | ---------- | ----------- | ----------------- | ---------------- | ----- |
| claude-sonnet-4-6-20250929 | anthropic | Yes/No     | Pass/Fail   | -                 | Yes/No           |       |
| claude-haiku-4-5-20251001  | anthropic | Yes/No     | Pass/Fail   | -                 | Yes/No           |       |
| gpt-5.1                    | openai    | Yes/No     | Pass/Fail   | error text if any | Yes/No           |       |
| gpt-5-mini                 | openai    | Yes/No     | Pass/Fail   | error text if any | Yes/No           |       |


---

## 8) After Diagram Creation: Verify in Database (New Gmail Login)

When you login with a new Gmail and generate diagrams, verify model usage and credit differences from DB records.

### Step 1: Find the test user ID

Run in SQL editor:

```sql
SELECT "id", "email", "createdAt"
FROM "Users"
WHERE "email" = '<your_new_gmail@example.com>';
```

Save the returned `id` as `<user_id>`.

### Step 2: Verify each diagram request used the expected model

```sql
SELECT
  "createdAt",
  "modelUsed",
  "inputTokens",
  "outputTokens",
  "cachedInputTokens",
  "cacheWriteInputTokens",
  "totalTokens",
  "creditsUsed",
  "costUsd",
  "errorMessage"
FROM "DiagramConversation"
WHERE "userId" = '<user_id>'
ORDER BY "createdAt" DESC
LIMIT 50;
```

How to read:

- `modelUsed` confirms which model handled the request.
- `creditsUsed` is the actual charged credits for that request.
- `errorMessage` helps if request failed.

### Step 3: Compare average credits by model (Sonnet vs GPT)

```sql
SELECT
  "modelUsed",
  COUNT(*) AS requests,
  ROUND(AVG("creditsUsed")::numeric, 4) AS avg_credits,
  ROUND(SUM("creditsUsed")::numeric, 4) AS total_credits,
  ROUND(AVG("costUsd")::numeric, 6) AS avg_cost_usd,
  ROUND(SUM("costUsd")::numeric, 6) AS total_cost_usd,
  ROUND(AVG("inputTokens")::numeric, 2) AS avg_input_tokens,
  ROUND(AVG("outputTokens")::numeric, 2) AS avg_output_tokens
FROM "DiagramConversation"
WHERE "userId" = '<user_id>'
GROUP BY "modelUsed"
ORDER BY total_credits DESC;
```

This is the best report to confirm:

- Sonnet usually consumes more credits than GPT for similar prompts.
- Credit difference is driven by pricing + token mix (especially output tokens and cache behavior).

### Step 4: Verify user credit balance moved correctly

```sql
SELECT
  "planCreditsLimit",
  "planCreditsUsed",
  "topupCreditsAvailable",
  "topupCreditsUsed",
  "totalCreditsLimit",
  "totalCreditsUsed",
  "totalCostUsd",
  "updatedAt"
FROM "UserCreditBalance"
WHERE "userId" = '<user_id>';
```

How to read:

- `totalCreditsUsed` should increase after each successful generation.
- `planCreditsUsed` increases first, then `topupCreditsUsed` once plan credits are exhausted.

### Step 5: Model-to-model comparison method (important)

For fair comparison between Sonnet and GPT:

- Use the same prompt text for each model.
- Run each model at least 3 times.
- Compare `avg_credits` and `avg_cost_usd` from Step 3.
- Ignore failed requests (`errorMessage` not null) in your final comparison.

Optional filtered comparison query:

```sql
SELECT
  "modelUsed",
  COUNT(*) AS requests,
  ROUND(AVG("creditsUsed")::numeric, 4) AS avg_credits
FROM "DiagramConversation"
WHERE "userId" = '<user_id>'
  AND "errorMessage" IS NULL
GROUP BY "modelUsed"
ORDER BY avg_credits DESC;
```

---

## 9) Troubleshooting

### `model_not_found`

- Model string is not valid for your account/provider.
- Fix `ANTHROPIC_MODEL` or `OPENAI_MODEL` to exact supported ID.

### `insufficient_quota`

- API key is valid, but project/org has no active quota.
- Enable billing or increase quota, then retry.

### No effect after editing `.env`

- App not restarted after env change.
- Restart `npm run dev`.

### Credits not deducting as expected

- Check server logs for model pricing lookup/fallback behavior.
- Confirm request is real (not mock mode).

---

## 10) Recommended Test Order

1. Sonnet baseline (confirm healthy baseline)
2. Haiku
3. GPT 5.1
4. GPT 5 mini
5. Return `.env` to Sonnet baseline after testing

This keeps production-like behavior safe while validating one model at a time.