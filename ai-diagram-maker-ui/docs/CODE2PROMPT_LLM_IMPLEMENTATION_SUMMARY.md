# Code2Prompt LLM Implementation Summary

This document provides a comprehensive overview of the Code2Prompt LLM integration, including architecture, implementation details, and usage guidelines.

## Overview

The Code2Prompt LLM integration enables users to generate diagrams directly from code repositories. The system:

1. Analyzes code repositories using the Code2Prompt service
2. Generates optimized prompts for diagram creation
3. Calls an LLM to generate D2 diagrams
4. Tracks token usage and automatically deducts credits
5. Saves conversation history for analytics and auditing

## Architecture

### Component Structure

```
┌─────────────────────────────────────────────────────────────┐
│                         Client                               │
│  (React Component calling server actions)                    │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│         code2prompt-actions.ts                               │
│  • generatePromptFromCode()                                  │
│  • generateDiagramFromCode() [COMBINED]                      │
│  • validateCode2PromptConfig()                               │
└──────────────┬───────────────────┬──────────────────────────┘
               │                   │
               ▼                   ▼
┌──────────────────────┐  ┌───────────────────────────────────┐
│ Code2Prompt Service  │  │  code2prompt-llm-actions.ts       │
│ (External API)       │  │  • generateDiagramFromPrompt()    │
└──────────────────────┘  └────────────┬──────────────────────┘
                                       │
                                       ▼
                          ┌────────────────────────────────────┐
                          │ code2prompt-ai-model-service.ts    │
                          │ • Model configuration              │
                          │ • Provider management              │
                          │ • API key validation               │
                          └────────────┬───────────────────────┘
                                       │
                                       ▼
                          ┌────────────────────────────────────┐
                          │    Vercel AI SDK                   │
                          │    (Anthropic/OpenAI)              │
                          └────────────┬───────────────────────┘
                                       │
                                       ▼
                          ┌────────────────────────────────────┐
                          │  Database (Prisma)                 │
                          │  • DiagramConversation             │
                          │  • UserCreditBalance               │
                          └────────────────────────────────────┘
```

## Implementation Files

### 1. Code2Prompt AI Model Service
**File**: `src/lib/server/code2prompt-ai-model-service.ts`

**Purpose**: Manages AI model configuration specifically for code2prompt feature.

**Key Features**:
- Singleton pattern for configuration management
- Support for both Anthropic and OpenAI providers
- API key validation
- Model instance creation
- Fallback to main API keys if dedicated keys not provided

**Configuration Priority**:
```typescript
CODE2PROMPT_ANTHROPIC_API_KEY → ANTHROPIC_API_KEY (fallback)
CODE2PROMPT_OPENAI_API_KEY → OPENAI_API_KEY (fallback)
```

**Example**:
```typescript
import { getCode2PromptModelService } from '@/lib/server/code2prompt-ai-model-service'

const modelService = getCode2PromptModelService()
const modelInstance = modelService.createModelInstance()
const modelName = modelService.getCurrentModelName()
```

### 2. Code2Prompt LLM Actions
**File**: `src/app/actions/code2prompt-llm-actions.ts`

**Purpose**: Server action that calls LLM with prompts and manages credit tracking.

**Main Function**: `generateDiagramFromPrompt()`

**Input**:
```typescript
{
  prompt: string              // The prompt to send to LLM
  diagramId?: string         // Optional diagram ID for tracking
  workspaceId?: string       // Optional workspace ID for tracking
}
```

**Output**:
```typescript
{
  success: boolean
  response?: string          // LLM-generated diagram code
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number       // Calculated credits (totalTokens/1000)
  modelUsed?: string         // Model name used
  error?: string
  details?: string
}
```

**Features**:
- Authenticates user
- Validates input
- Calls LLM using Vercel AI SDK
- Tracks token usage
- Calculates credits (1 credit = 1000 tokens)
- Saves conversation to database
- Updates UserCreditBalance atomically
- Comprehensive error handling
- Logging for debugging and monitoring

### 3. Combined Code2Prompt Actions
**File**: `src/app/actions/code2prompt-actions.ts`

**New Function**: `generateDiagramFromCode()`

**Purpose**: Orchestrates the complete workflow from code to diagram.

**Workflow**:
1. Call `generatePromptFromCode()` to analyze repository
2. Extract prompt from response
3. Call `generateDiagramFromPrompt()` with the prompt
4. Return combined results

**Input**:
```typescript
{
  repositoryUrl: string
  diagramType: 'class' | 'sequence' | 'component' | 'erd'
  selectedPaths?: string[]
  excludePatterns?: string[]
  accessToken?: string       // For private repos
  branch?: string
  customInstructions?: string
  config?: ModelConfiguration
  workspaceId?: string       // For credit tracking
}
```

**Output**:
```typescript
{
  success: boolean
  diagram?: string           // Generated D2 diagram code
  prompt?: string           // Generated prompt from code
  metadata?: PromptMetadata  // Files analyzed, lines, etc.
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number
  modelUsed?: string
  error?: string
  details?: string
}
```

### 4. Type Definitions
**File**: `src/types/code2prompt.ts`

**Updated**: Added `workspaceId` field to `GeneratePromptInput`

```typescript
export interface GeneratePromptInput {
  repositoryUrl: string;
  diagramType: ApiDiagramType;
  selectedPaths?: string[];
  excludePatterns?: string[];
  accessToken?: string;
  branch?: string;
  customInstructions?: string;
  config?: ApiModelConfiguration;
  workspaceId?: string; // NEW: For tracking conversations
}
```

## Credit Management

### Credit Calculation

**Formula**: `creditsUsed = Math.ceil(totalTokens / 1000)`

**Examples**:
- 500 tokens = 1 credit
- 1,000 tokens = 1 credit
- 1,001 tokens = 2 credits
- 2,500 tokens = 3 credits

### Database Transaction

Credits are updated atomically using Prisma transactions:

```typescript
await prismaClient.$transaction(async (tx) => {
  // 1. Create conversation record
  await tx.diagramConversation.create({ ... })
  
  // 2. Update user credit balance
  await updateUserCreditBalance(userId, creditsUsed, costUsd)
})
```

### Tables Updated

1. **DiagramConversation**
   - Stores complete conversation history
   - Tracks token usage per interaction
   - Records model used and processing time
   - Captures error messages

2. **UserCreditBalance**
   - Updates `totalCreditsUsed`
   - Updates `planCreditsUsed` or `topupCreditsUsed`
   - Updates `totalCostUsd`

## Environment Variables

### Required Configuration

```bash
# Code2Prompt Service
CODE2PROMPT_SERVER_URL=https://your-code2prompt-service.com
CODE2PROMPT_SERVER_API_KEY=your-api-key

# AI Provider Selection
CODE2PROMPT_AI_PROVIDER=anthropic  # or 'openai'

# Temperature (0.0 = deterministic, 1.0 = creative)
CODE2PROMPT_AI_TEMPERATURE=0.0

# Model Configuration
CODE2PROMPT_ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
CODE2PROMPT_OPENAI_MODEL=gpt-4o-mini

# Dedicated API Keys (optional, falls back to main keys)
CODE2PROMPT_ANTHROPIC_API_KEY=sk-ant-xxxxx
CODE2PROMPT_OPENAI_API_KEY=sk-xxxxx

# Fallback API Keys
ANTHROPIC_API_KEY=sk-ant-xxxxx
OPENAI_API_KEY=sk-xxxxx
```

### Configuration Validation

```typescript
import { validateCode2PromptConfig } from '@/app/actions/code2prompt-actions'

const result = await validateCode2PromptConfig()
if (!result.isValid) {
  console.error('Configuration error:', result.error)
}
```

## Usage Examples

### Example 1: Generate Diagram from Repository

```typescript
import { generateDiagramFromCode } from '@/app/actions/code2prompt-actions'

const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/terrastruct/d2',
  diagramType: 'class',
  selectedPaths: ['d2graph/', 'd2parser/'],
  workspaceId: 'workspace-123',
})

if (result.success) {
  console.log('Diagram:', result.diagram)
  console.log('Credits used:', result.creditsUsed)
  console.log('Files analyzed:', result.metadata?.filesAnalyzed)
}
```

### Example 2: Direct LLM Call

```typescript
import { generateDiagramFromPrompt } from '@/app/actions/code2prompt-llm-actions'

const result = await generateDiagramFromPrompt({
  prompt: 'Create a sequence diagram for user authentication...',
  workspaceId: 'workspace-123',
})

if (result.success) {
  console.log('Response:', result.response)
  console.log('Tokens:', result.tokensUsed?.totalTokens)
}
```

### Example 3: Private Repository

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/private-org/private-repo',
  diagramType: 'erd',
  accessToken: process.env.GITHUB_TOKEN,
  branch: 'develop',
  workspaceId: 'workspace-123',
})
```

### Example 4: Custom Instructions

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/auth-service',
  diagramType: 'sequence',
  customInstructions: `
    Focus on authentication flow with:
    - Login sequence
    - Token validation
    - Session management
    Include error handling paths
  `,
  workspaceId: 'workspace-123',
})
```

## Error Handling

### Error Types

| Error | Description | Resolution |
|-------|-------------|------------|
| `Unauthorized` | User not logged in | Redirect to login |
| `Invalid request` | Missing required fields | Validate input |
| `Authentication failed` | Invalid API key | Check Code2Prompt API key |
| `Resource not found` | Repository not found | Verify URL and access |
| `Rate limit exceeded` | Too many requests | Implement backoff, wait |
| `Service unavailable` | Service down | Retry later |
| `Configuration error` | Invalid AI config | Check API keys |
| `Model error` | Model not available | Check model name |

### Example Error Handling

```typescript
const result = await generateDiagramFromCode(input)

if (!result.success) {
  switch (result.error) {
    case 'Unauthorized':
      redirectToLogin()
      break
    case 'Rate limit exceeded':
      showRetryMessage(result.details)
      break
    case 'Configuration error':
      notifyAdmin(result.details)
      showMaintenanceMessage()
      break
    default:
      showErrorMessage(result.error, result.details)
  }
}
```

## Testing

### Unit Tests

Test individual components:

```typescript
// Test model service
const modelService = getCode2PromptModelService()
expect(modelService.getModelConfig()).toBeDefined()

// Test config validation
const configResult = await validateCode2PromptConfig()
expect(configResult.isValid).toBe(true)
```

### Integration Tests

Test complete workflow:

```typescript
// Test end-to-end flow
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/test-repo',
  diagramType: 'class',
  workspaceId: 'test-workspace',
})

expect(result.success).toBe(true)
expect(result.diagram).toBeDefined()
expect(result.creditsUsed).toBeGreaterThan(0)
```

### Manual Testing

1. Test with public repository
2. Test with private repository (with token)
3. Test with invalid repository URL
4. Test with different diagram types
5. Test credit deduction
6. Test error scenarios

## Monitoring and Analytics

### Metrics to Track

1. **Usage Metrics**
   - Total diagrams generated
   - Average tokens per generation
   - Average credits per generation
   - Generation success rate

2. **Performance Metrics**
   - Average processing time
   - Code2Prompt service latency
   - LLM response time
   - Database transaction time

3. **Cost Metrics**
   - Total tokens consumed
   - Total credits consumed
   - Cost per diagram type
   - Cost per repository size

4. **Error Metrics**
   - Error rate by type
   - Failed generations
   - API errors
   - Configuration issues

### Querying Analytics

```sql
-- Total diagrams generated
SELECT COUNT(*) FROM "DiagramConversation" 
WHERE "llmResponse" IS NOT NULL;

-- Average tokens per diagram type
SELECT 
  "modelUsed",
  AVG("totalTokens") as avg_tokens,
  AVG("creditsUsed") as avg_credits
FROM "DiagramConversation"
GROUP BY "modelUsed";

-- Credit consumption by user
SELECT 
  "userId",
  SUM("creditsUsed") as total_credits,
  COUNT(*) as conversation_count
FROM "DiagramConversation"
WHERE "createdAt" >= NOW() - INTERVAL '30 days'
GROUP BY "userId"
ORDER BY total_credits DESC;
```

## Best Practices

### 1. API Key Management
- Use dedicated API keys for code2prompt
- Rotate keys regularly
- Monitor usage and set alerts
- Keep keys in secure environment variables

### 2. Credit Management
- Set credit limits per user tier
- Implement credit top-ups
- Show remaining credits to users
- Alert users when credits are low

### 3. Error Handling
- Always check result.success
- Log errors for debugging
- Show user-friendly error messages
- Implement retry logic for transient errors

### 4. Performance Optimization
- Cache frequently accessed repositories
- Use appropriate model for task complexity
- Implement request throttling
- Monitor and optimize token usage

### 5. Security
- Validate all user inputs
- Sanitize repository URLs
- Protect API keys
- Use HTTPS for all API calls
- Implement rate limiting

## Deployment Checklist

- [ ] Set all environment variables
- [ ] Verify API keys are valid
- [ ] Test Code2Prompt service connectivity
- [ ] Test LLM provider connectivity
- [ ] Run database migrations
- [ ] Test credit system end-to-end
- [ ] Set up monitoring and alerting
- [ ] Configure rate limiting
- [ ] Test error handling scenarios
- [ ] Verify logging is working
- [ ] Test with sample repositories
- [ ] Document API endpoints
- [ ] Set up backup API keys
- [ ] Configure production logging
- [ ] Test rollback procedures

## Troubleshooting

### Common Issues

**Issue**: "Configuration Error: AI service configuration is invalid"
- **Cause**: Missing or invalid API key
- **Solution**: Set correct API key in environment

**Issue**: Credits not deducting
- **Cause**: Database transaction failure
- **Solution**: Check database connection and logs

**Issue**: High token usage
- **Cause**: Large code repositories or verbose prompts
- **Solution**: Use file patterns to limit analysis scope

**Issue**: Slow response times
- **Cause**: Large repositories or complex prompts
- **Solution**: Optimize file selection, use faster models

## Related Documentation

- [Code2Prompt AI Configuration](./CODE2PROMPT_AI_CONFIGURATION.md) - Detailed AI configuration
- [Code2Prompt Integration](./CODE2PROMPT_INTEGRATION.md) - Service integration details
- [Usage Examples](./examples/code2prompt-llm-example.ts) - Comprehensive examples
- [Credit System](./SIMPLE_CREDIT_IMPLEMENTATION.md) - Credit management
- [Token Tracking](./TOKEN_USAGE_TRACKING.md) - Token usage tracking

## Support and Feedback

For issues or feature requests, please:
1. Check the troubleshooting section
2. Review example code
3. Check environment configuration
4. Review application logs
5. Contact support with relevant logs and details

---

**Implementation Date**: October 2025  
**Last Updated**: October 2025  
**Version**: 1.0.0

