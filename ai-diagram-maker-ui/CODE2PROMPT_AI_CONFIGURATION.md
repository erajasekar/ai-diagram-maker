# Code2Prompt AI Configuration

This document describes the AI model configuration for the Code2Prompt feature that generates diagrams from code repositories.

## Overview

The Code2Prompt feature uses a dedicated AI configuration to convert code repositories into diagram prompts and then generate diagrams. This allows for separate model configuration from the main chat feature.

## Architecture

The implementation consists of three main components:

1. **Code2Prompt AI Model Service** (`src/lib/server/code2prompt-ai-model-service.ts`)
   - Manages AI model configuration for code2prompt
   - Supports both Anthropic and OpenAI providers
   - Validates API keys and creates model instances

2. **Code2Prompt LLM Actions** (`src/app/actions/code2prompt-llm-actions.ts`)
   - Server action that calls LLM with generated prompts
   - Tracks token usage and calculates credits
   - Updates UserCreditBalance automatically
   - Saves conversation history in DiagramConversation table

3. **Combined Code2Prompt Actions** (`src/app/actions/code2prompt-actions.ts`)
   - Orchestrates the complete workflow
   - Calls Code2Prompt service to generate prompt from repository
   - Calls LLM with generated prompt to create diagram
   - Returns combined results with token usage and metadata

## Environment Variables

### Primary Configuration

```bash
# AI Provider Selection
CODE2PROMPT_AI_PROVIDER=anthropic  # or 'openai'

# Temperature (0.0 to 1.0, default: 0.0)
CODE2PROMPT_AI_TEMPERATURE=0.0

# Model Configuration
CODE2PROMPT_ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
CODE2PROMPT_OPENAI_MODEL=gpt-4o-mini

# API Keys (dedicated keys for code2prompt)
CODE2PROMPT_ANTHROPIC_API_KEY=sk-ant-xxxxx
CODE2PROMPT_OPENAI_API_KEY=sk-xxxxx
```

### Fallback Configuration

If dedicated Code2Prompt API keys are not provided, the system falls back to the main API keys:

```bash
# Fallback API Keys (used if CODE2PROMPT_* keys not set)
ANTHROPIC_API_KEY=sk-ant-xxxxx
OPENAI_API_KEY=sk-xxxxx
```

## Configuration Priority

The service follows this priority for configuration:

1. **Provider Selection**: 
   - `CODE2PROMPT_AI_PROVIDER` (defaults to 'anthropic')

2. **Model Selection**:
   - For Anthropic: `CODE2PROMPT_ANTHROPIC_MODEL` (defaults to 'claude-3-5-sonnet-20241022')
   - For OpenAI: `CODE2PROMPT_OPENAI_MODEL` (defaults to 'gpt-4o-mini')

3. **API Keys**:
   - For Anthropic: `CODE2PROMPT_ANTHROPIC_API_KEY` → `ANTHROPIC_API_KEY`
   - For OpenAI: `CODE2PROMPT_OPENAI_API_KEY` → `OPENAI_API_KEY`

## Usage Example

### Server-Side Action

```typescript
import { generateDiagramFromCode } from '@/app/actions/code2prompt-actions'

// Generate diagram from GitHub repository
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/repo',
  diagramType: 'sequence',
  selectedPaths: ['src/'],
  workspaceId: 'workspace-id', // Optional
})

if (result.success) {
  console.log('Diagram:', result.diagram)
  console.log('Tokens used:', result.tokensUsed)
  console.log('Credits consumed:', result.creditsUsed)
  console.log('Model:', result.modelUsed)
} else {
  console.error('Error:', result.error, result.details)
}
```

### Direct LLM Call

```typescript
import { generateDiagramFromPrompt } from '@/app/actions/code2prompt-llm-actions'

// Generate diagram from custom prompt
const result = await generateDiagramFromPrompt({
  prompt: 'Create a sequence diagram for user authentication flow...',
  workspaceId: 'workspace-id', // Optional
  diagramId: 'diagram-id', // Optional
})

if (result.success) {
  console.log('Response:', result.response)
  console.log('Tokens used:', result.tokensUsed)
  console.log('Credits consumed:', result.creditsUsed)
}
```

## Credit Management

The system automatically tracks and deducts credits based on token usage:

### Credit Calculation

- **Formula**: `creditsUsed = Math.ceil(totalTokens / 1000)`
- **Example**: 2,500 tokens = 3 credits

### Database Updates

Credits are automatically updated in the `UserCreditBalance` table when:

1. LLM call completes successfully
2. Token usage is tracked
3. Conversation is saved to `DiagramConversation` table

The credit update happens in a transaction with conversation creation to ensure consistency.

### Tracking

All LLM calls are tracked in the `DiagramConversation` table with:

- `prompt`: The full prompt sent to LLM
- `llmResponse`: The response from LLM
- `inputTokens`: Number of input tokens
- `outputTokens`: Number of output tokens
- `totalTokens`: Total tokens (input + output)
- `creditsUsed`: Credits deducted from user balance
- `modelUsed`: Name of the model used
- `processingTime`: Time taken in milliseconds
- `errorMessage`: Error message if call failed

## Error Handling

The implementation includes comprehensive error handling for:

### Configuration Errors
- Missing or invalid API keys
- Invalid provider selection
- Missing environment variables

### API Errors
- Rate limiting (429 errors)
- Authentication failures (401/403)
- Model not found (404)
- Service unavailable (500/502/503)

### Processing Errors
- Empty or invalid prompts
- Token calculation failures
- Database transaction errors

All errors are logged and returned with appropriate error messages and details.

## Best Practices

1. **Separate API Keys**: Use dedicated API keys for code2prompt to:
   - Track usage separately
   - Set different rate limits
   - Avoid interference with main chat feature

2. **Model Selection**: Choose appropriate models based on:
   - Code complexity and size
   - Desired diagram quality
   - Token usage and cost considerations
   - Response speed requirements

3. **Temperature Settings**: 
   - Use 0.0 for deterministic, consistent results
   - Use higher values (0.5-0.8) for more creative diagrams

4. **Monitoring**: Track metrics for:
   - Token usage per repository
   - Credit consumption trends
   - Model performance
   - Error rates

## Testing

To test the configuration:

```typescript
// Test code2prompt service configuration
import { validateCode2PromptConfig } from '@/app/actions/code2prompt-actions'

const configResult = await validateCode2PromptConfig()
if (configResult.isValid) {
  console.log('✅ Code2Prompt service configured correctly')
} else {
  console.error('❌ Configuration error:', configResult.error)
}
```

## Deployment

### Environment Setup

1. Add environment variables to your `.env` file or deployment platform
2. Ensure API keys have sufficient quota
3. Verify model availability in your region
4. Test with sample repositories before production

### Vercel Deployment

```bash
# Set environment variables in Vercel
vercel env add CODE2PROMPT_AI_PROVIDER
vercel env add CODE2PROMPT_ANTHROPIC_API_KEY
vercel env add CODE2PROMPT_ANTHROPIC_MODEL
# ... other variables
```

### Monitoring

Monitor the following in production:

- Credit consumption rate
- Average tokens per diagram generation
- Error rates and types
- Model response times
- API quota utilization

## Troubleshooting

### Issue: "Configuration Error: AI service configuration is invalid"

**Solution**: Check that API keys are correctly set for the configured provider.

```bash
# For Anthropic
export CODE2PROMPT_ANTHROPIC_API_KEY=your-key

# For OpenAI
export CODE2PROMPT_OPENAI_API_KEY=your-key
```

### Issue: "Rate limit exceeded"

**Solution**: 
1. Implement request throttling
2. Use different API keys
3. Upgrade API plan
4. Add retry logic with exponential backoff

### Issue: Credits not updating

**Solution**: Check database transaction logs and ensure:
1. `UserCreditBalance` record exists for user
2. Database connection is stable
3. Transaction completes successfully
4. No foreign key constraint violations

## Related Documentation

- [Code2Prompt Integration](./CODE2PROMPT_INTEGRATION.md)
- [API Structure Guide](./API_STRUCTURE_GUIDE.md)
- [Credit System](./SIMPLE_CREDIT_IMPLEMENTATION.md)
- [Token Usage Tracking](./TOKEN_USAGE_TRACKING.md)

