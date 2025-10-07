# Token Usage and Credit Tracking Implementation

## Overview
Successfully implemented comprehensive token usage tracking and credit logging to `UserCreditBalance` for the diagram generation API (`/api/v1/diagrams/generate`).

## Implementation Details

### 1. DiagramGenerationService Updates
**File**: `/src/lib/server/diagram-generation-service.ts`

#### Changes Made:
- **Enhanced Response Interface**: Added `usage` and `modelUsed` fields to `DiagramGenerationResponse`
  ```typescript
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  modelUsed?: string;
  ```

- **Token Extraction**: Extracts token usage from AI SDK's `generateText` response
  - Maps `inputTokens` → `promptTokens`
  - Maps `outputTokens` → `completionTokens`
  - Calculates `totalTokens` as sum of input and output tokens

- **Model Tracking**: Includes model information in format `provider:model` (e.g., `openai:gpt-4`, `anthropic:claude-3-5-sonnet`)

### 2. API Route Updates
**File**: `/src/app/api/v1/diagrams/generate/route.ts`

#### Changes Made:
- **Import**: Added `updateUserCreditBalance` from `@/prisma/subscriptionFunctions`

- **Credit Calculation**: 
  ```typescript
  const creditsUsed = Math.ceil(result.usage.totalTokens / 1000);
  ```
  - 1 credit = 1,000 tokens (consistent with existing system)

- **Logging**: Comprehensive token usage logging
  ```
  === Token Usage ===
  Prompt tokens: X
  Completion tokens: Y
  Total tokens: Z
  Credits used: N
  Model: provider:model
  ```

- **Database Update**: Calls `updateUserCreditBalance(userId, creditsUsed)` to update `UserCreditBalance`
  - Handles billing cycle resets automatically
  - Graceful error handling (doesn't fail request if credit tracking fails)

### 3. Credit Balance Tracking

The `UserCreditBalance` model tracks:
- **Plan Credits**: `planCreditsUsed` - credits from subscription plan
- **Top-up Credits**: `topupCreditsUsed` - credits from purchases
- **Total Credits**: `totalCreditsUsed` - combined usage
- **Cost Tracking**: `planCostUsd`, `topupCostUsd`, `totalCostUsd`
- **Billing Cycle**: Automatic reset when cycle ends with history archival

### 4. Example Updates
**File**: `/examples/api-diagram-generation-example.ts`

Updated to show token usage in response:
```typescript
if (result.usage) {
  console.log('📊 Token Usage:');
  console.log('  Prompt tokens:', result.usage.promptTokens);
  console.log('  Completion tokens:', result.usage.completionTokens);
  console.log('  Total tokens:', result.usage.totalTokens);
  console.log('  Credits used:', Math.ceil(result.usage.totalTokens / 1000));
  console.log('  Model:', result.modelUsed);
}
```

## How It Works

1. **User makes API request** → `/api/v1/diagrams/generate`
2. **Authentication** → Validates API key or session
3. **Credit check** → Ensures user has credits remaining
4. **LLM Generation** → Calls AI model to generate D2 code
5. **Token extraction** → Captures usage from AI SDK response
6. **D2 Compilation** → Compiles D2 code to SVG
7. **Credit logging** → Updates `UserCreditBalance` with credits used
8. **Response** → Returns SVG, D2 code, and usage metadata

## Benefits

✅ **Accurate Tracking**: Token usage logged directly from AI SDK  
✅ **Credit Management**: Automatic credit deduction from user balance  
✅ **Billing Cycle Support**: Handles cycle resets and history archival  
✅ **Model Transparency**: Tracks which model was used for each request  
✅ **Cost Analysis**: Enables cost tracking and optimization  
✅ **Error Resilience**: Credit tracking failures don't break diagram generation  

## Database Schema

### UserCreditBalance
```prisma
model UserCreditBalance {
  id                    String    @id @default(cuid())
  userId                String    @unique
  billingCycleStartDate DateTime
  billingCycleEndDate   DateTime
  
  planCreditsLimit      Decimal
  planCreditsUsed       Decimal   @default(0)
  planCostUsd           Decimal   @default(0)
  
  topupCreditsAvailable Decimal   @default(0)
  topupCreditsUsed      Decimal   @default(0)
  topupCostUsd          Decimal   @default(0)
  
  totalCreditsLimit     Decimal
  totalCreditsUsed      Decimal
  totalCostUsd          Decimal
  
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
}
```

## API Response Format

### Success Response
```json
{
  "success": true,
  "svg": "<svg>...</svg>",
  "d2Code": "...",
  "text": "...",
  "usage": {
    "promptTokens": 150,
    "completionTokens": 300,
    "totalTokens": 450
  },
  "modelUsed": "openai:gpt-4"
}
```

## Testing

Run the example to test:
```bash
API_KEY=your_api_key npm run example
```

Or use the example file directly:
```bash
npx tsx examples/api-diagram-generation-example.ts
```

## Notes

- **Credit Calculation**: 1 credit = 1,000 tokens (rounded up)
- **Mock Mode**: When `useMock: true`, no credits are charged
- **Error Handling**: Credit tracking errors are logged but don't fail the request
- **Consistency**: Uses same credit calculation as DiagramConversation tracking
