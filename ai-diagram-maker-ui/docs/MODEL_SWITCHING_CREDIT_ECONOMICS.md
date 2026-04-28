# Model Switching + Credit Economics

## Current credit flow

1. Chat/API request runs an LLM call and receives token usage.
2. Cost is computed by token type in `model-pricing.ts`:
   - Input
   - Cache read
   - Cache write
   - Output
3. Credits are calculated as:
   - `baseCostPerCredit = cost of 1000 base input tokens`
   - `creditsUsed = ceil(totalCost / baseCostPerCredit)`
4. Conversation usage is saved and user credit balance is decremented.

## Credit formula

| Metric | Formula |
|---|---|
| Input cost | `(inputTokens / 1_000_000) * baseInputPricePerMTok` |
| Cache read cost | `(cachedInputTokens / 1_000_000) * cacheHitsPricePerMTok` |
| Cache write cost | `(cacheWriteInputTokens / 1_000_000) * cacheWritePricePerMTok` |
| Output cost | `(outputTokens / 1_000_000) * outputPricePerMTok` |
| Total cost | `input + cacheRead + cacheWrite + output` |
| Base cost/credit | `(1000 / 1_000_000) * baseInputPricePerMTok` |
| Credits used | `ceil(totalCost / baseCostPerCredit)` |

## Single-response examples (Claude Sonnet 4.6)

Sonnet 4.6 pricing used by system:
- Base input: `$3 / MTok`
- Output: `$15 / MTok`
- Cache write: `$3.75 / MTok`
- Cache read: `$0.30 / MTok`
- Base cost per credit: `$0.003`

| Scenario | Input | Cache Write | Cache Read | Output | Total Cost (USD) | Credits |
|---|---:|---:|---:|---:|---:|---:|
| First request (cache setup) | 1,000 | 8,000 | 0 | 2,000 | 0.0630 | 21 |
| Follow-up (cache hit) | 1,000 | 0 | 8,000 | 2,000 | 0.0354 | 12 |
| Balanced small request | 1,000 | 0 | 0 | 1,000 | 0.0180 | 6 |

## Credit allocation by dollar pack

Current PAYG packs:

| Pack Price | Credits | Revenue | Estimated Infra Cost at Sonnet 4.6 Baseline (`credits * 0.003`) | Gross Profit | Gross Margin |
|---:|---:|---:|---:|---:|---:|
| $5 | 100 | $5.00 | $0.30 | $4.70 | 94.0% |
| $10 | 200 | $10.00 | $0.60 | $9.40 | 94.0% |
| $15 | 300 | $15.00 | $0.90 | $14.10 | 94.0% |

Notes:
- These are baseline estimates at Sonnet base-credit unit.
- Real profit changes by model mix and output/cache distribution.

## Available model families for switching

Configured/default chat options now include:

| Provider | Family | Example IDs |
|---|---|---|
| Anthropic | Claude | `claude-sonnet-4.6`, `claude-haiku-4.5` |
| OpenAI | ChatGPT/GPT | `gpt-5.1-mini`, `gpt-5.1` |

OpenAI pricing is config-driven through:
- `OPENAI_MODEL_PRICING_JSON` (server)
- optional `NEXT_PUBLIC_OPENAI_MODEL_PRICING_JSON` (client fallback for local calculations)

Chat model list can be configured with:
- `CHAT_MODEL_OPTIONS_JSON` (server allowlist)
- `NEXT_PUBLIC_CHAT_MODEL_OPTIONS_JSON` (client picker list)

## Model switching implementation summary

- Chat UI now exposes model picker (chat-only scope).
- Selected model is sent in chat payload as `selectedModel`.
- Server validates selected model against allowlist and resolves provider/model per request.
- Existing Sonnet 4.6 behavior remains unchanged when user keeps default model.
- Credit calculation remains cost-based and model-aware.

## Rollout notes

1. Set `CHAT_MODEL_OPTIONS_JSON` with enabled models.
2. Set `OPENAI_MODEL_PRICING_JSON` for every OpenAI model in allowlist.
3. Optionally mirror picker options in `NEXT_PUBLIC_CHAT_MODEL_OPTIONS_JSON`.
4. Monitor `modelUsed`, `costUsd`, and `creditsUsed` in conversation records.
5. Keep Sonnet 4.6 as first/default option during initial rollout.
