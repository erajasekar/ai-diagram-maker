# Code2Prompt Server Actions

This directory contains server actions for the Code2Prompt feature, which generates diagrams from code repositories using AI.

## 📁 Files

### `code2prompt-actions.ts`
Main server actions for Code2Prompt functionality.

**Functions**:
- `generatePromptFromCode()` - Analyzes code repository and generates optimized prompt
- `generateDiagramFromCode()` - **[NEW]** Complete workflow: code → prompt → diagram
- `validateCode2PromptConfig()` - Validates Code2Prompt service configuration

### `code2prompt-llm-actions.ts` ⭐ NEW
LLM integration for diagram generation with automatic credit tracking.

**Functions**:
- `generateDiagramFromPrompt()` - Calls LLM with prompt and tracks usage

## 🚀 Quick Start

### Option 1: Complete Workflow (Recommended)

Generate diagram directly from code repository:

```typescript
import { generateDiagramFromCode } from '@/app/actions/code2prompt-actions'

const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/repo',
  diagramType: 'class',
  selectedPaths: ['src/'],
  workspaceId: 'workspace-id',
})

if (result.success) {
  console.log('Diagram:', result.diagram)
  console.log('Tokens used:', result.tokensUsed.totalTokens)
  console.log('Credits consumed:', result.creditsUsed)
}
```

### Option 2: Two-Step Process

For more control, use the two-step process:

```typescript
import { generatePromptFromCode } from '@/app/actions/code2prompt-actions'
import { generateDiagramFromPrompt } from '@/app/actions/code2prompt-llm-actions'

// Step 1: Generate prompt from code
const promptResult = await generatePromptFromCode({
  repositoryUrl: 'https://github.com/user/repo',
  diagramType: 'class',
})

if (promptResult.success && promptResult.prompt) {
  // Optional: Review or modify the prompt here
  
  // Step 2: Generate diagram from prompt
  const diagramResult = await generateDiagramFromPrompt({
    prompt: promptResult.prompt,
    workspaceId: 'workspace-id',
  })
  
  if (diagramResult.success) {
    console.log('Diagram:', diagramResult.response)
  }
}
```

## 📋 API Reference

### `generateDiagramFromCode(input)`

Orchestrates the complete workflow from code repository to diagram.

**Input**:
```typescript
{
  repositoryUrl: string        // GitHub repository URL
  diagramType: 'class' | 'sequence' | 'component' | 'erd'
  selectedPaths?: string[]     // Paths to include
  excludePatterns?: string[]   // Patterns to exclude
  accessToken?: string         // For private repos
  branch?: string              // Branch name
  instructions: string         // Required instructions for diagram generation
  config?: ModelConfiguration  // Advanced config
  workspaceId?: string        // Workspace for tracking
}
```

**Output**:
```typescript
{
  success: boolean
  diagram?: string             // Generated D2 diagram
  prompt?: string             // Generated prompt
  metadata?: {
    filesAnalyzed: number
    totalLines: number
    // ... more metadata
  }
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number        // Credits consumed
  modelUsed?: string          // AI model used
  error?: string
  details?: string
}
```

### `generateDiagramFromPrompt(input)`

Calls LLM with a custom prompt to generate diagram.

**Input**:
```typescript
{
  prompt: string              // The prompt to send to LLM
  diagramId?: string         // Optional diagram ID
  workspaceId?: string       // Optional workspace ID
}
```

**Output**:
```typescript
{
  success: boolean
  response?: string           // LLM response
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number       // Credits consumed
  modelUsed?: string         // AI model used
  error?: string
  details?: string
}
```

### `generatePromptFromCode(input)`

Analyzes code repository and generates optimized prompt.

**Input**:
```typescript
{
  repositoryUrl: string
  diagramType: 'class' | 'sequence' | 'component' | 'erd'
  selectedPaths?: string[]
  excludePatterns?: string[]
  accessToken?: string
  branch?: string
  instructions: string
  config?: ModelConfiguration
}
```

**Output**:
```typescript
{
  success: boolean
  prompt?: string            // Generated prompt
  metadata?: {
    filesAnalyzed: number
    totalLines: number
    // ... more
  }
  error?: string
  details?: string
}
```

## 🎯 Use Cases

### 1. Public Repository Analysis

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/terrastruct/d2',
  diagramType: 'class',
  selectedPaths: ['d2graph/', 'd2parser/'],
})
```

### 2. Private Repository Analysis

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/private-org/repo',
  diagramType: 'sequence',
  accessToken: process.env.GITHUB_TOKEN,
  branch: 'develop',
})
```

### 3. Custom Prompt Generation

```typescript
const result = await generateDiagramFromPrompt({
  prompt: `
    Create a class diagram for an e-commerce system with:
    - User management
    - Product catalog
    - Shopping cart
    - Order processing
    - Payment gateway integration
  `,
})
```

### 4. Filtered Analysis

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/full-stack-app',
  diagramType: 'component',
  selectedPaths: ['src/'],
  excludePatterns: [
    '**/node_modules/**',
    '**/*.test.ts',
    '**/dist/**',
  ],
})
```

## 💰 Credit Management

### Automatic Tracking

Credits are **automatically tracked and deducted** when you call:
- `generateDiagramFromCode()` - Deducts based on LLM call
- `generateDiagramFromPrompt()` - Deducts based on tokens used

### Credit Calculation

```
creditsUsed = Math.ceil(totalTokens / 1000)
```

**Examples**:
- 500 tokens = 1 credit
- 1,500 tokens = 2 credits
- 2,500 tokens = 3 credits

### Database Updates

The following happens automatically in a transaction:

1. **DiagramConversation** record created with:
   - Prompt and response
   - Token usage (input, output, total)
   - Credits used
   - Model used
   - Processing time

2. **UserCreditBalance** updated with:
   - Credits deducted
   - Updated usage totals
   - Timestamp

## ⚠️ Error Handling

### Error Types

| Error | Description | Action |
|-------|-------------|--------|
| `Unauthorized` | User not logged in | Redirect to login |
| `Invalid request` | Missing fields | Validate input |
| `Authentication failed` | Invalid API key | Check credentials |
| `Resource not found` | Repo not found | Verify URL |
| `Rate limit exceeded` | Too many requests | Retry with backoff |
| `Service unavailable` | Service down | Try later |
| `Configuration error` | Invalid config | Check env vars |

### Handling Errors

```typescript
const result = await generateDiagramFromCode(input)

if (!result.success) {
  // Log the error
  console.error('Error:', result.error)
  console.error('Details:', result.details)
  
  // Show user-friendly message
  showErrorToast(result.error)
  
  // Handle specific errors
  if (result.error === 'Rate limit exceeded') {
    // Implement retry logic
    await sleep(5000)
    // Retry...
  }
}
```

## 🔧 Configuration

### Environment Variables

```bash
# Required
CODE2PROMPT_SERVER_URL=https://your-service.com
CODE2PROMPT_SERVER_API_KEY=your-key

# Optional - AI Configuration for Code2Prompt
CODE2PROMPT_AI_PROVIDER=anthropic
CODE2PROMPT_AI_TEMPERATURE=0.0
CODE2PROMPT_ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
CODE2PROMPT_OPENAI_MODEL=gpt-4o-mini

# Optional - Dedicated API Keys
CODE2PROMPT_ANTHROPIC_API_KEY=sk-ant-xxxxx
CODE2PROMPT_OPENAI_API_KEY=sk-xxxxx
```

### Validation

```typescript
import { validateCode2PromptConfig } from '@/app/actions/code2prompt-actions'

const result = await validateCode2PromptConfig()
if (!result.isValid) {
  console.error('Config error:', result.error)
}
```

## 📊 Monitoring

### Track Usage

```typescript
// In your analytics/monitoring system
if (result.success) {
  trackEvent('diagram_generated', {
    diagram_type: input.diagramType,
    tokens_used: result.tokensUsed?.totalTokens,
    credits_used: result.creditsUsed,
    model_used: result.modelUsed,
    files_analyzed: result.metadata?.filesAnalyzed,
  })
}
```

### Database Queries

```sql
-- Recent generations
SELECT * FROM "DiagramConversation" 
ORDER BY "createdAt" DESC 
LIMIT 10;

-- Total usage by user
SELECT 
  "userId",
  COUNT(*) as generations,
  SUM("totalTokens") as total_tokens,
  SUM("creditsUsed") as total_credits
FROM "DiagramConversation"
GROUP BY "userId";
```

## 🧪 Testing

### Example Test

```typescript
import { generateDiagramFromCode } from '@/app/actions/code2prompt-actions'

describe('generateDiagramFromCode', () => {
  it('should generate diagram from public repo', async () => {
    const result = await generateDiagramFromCode({
      repositoryUrl: 'https://github.com/user/test-repo',
      diagramType: 'class',
    })
    
    expect(result.success).toBe(true)
    expect(result.diagram).toBeDefined()
    expect(result.creditsUsed).toBeGreaterThan(0)
  })
  
  it('should handle invalid repo', async () => {
    const result = await generateDiagramFromCode({
      repositoryUrl: 'https://github.com/invalid/invalid',
      diagramType: 'class',
    })
    
    expect(result.success).toBe(false)
    expect(result.error).toBe('Resource not found')
  })
})
```

## 📚 Additional Resources

- **Full Documentation**: [CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md](../../CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md)
- **Quick Start**: [CODE2PROMPT_QUICK_START.md](../../CODE2PROMPT_QUICK_START.md)
- **Examples**: [examples/code2prompt-llm-example.ts](../../examples/code2prompt-llm-example.ts)
- **AI Configuration**: [CODE2PROMPT_AI_CONFIGURATION.md](../../CODE2PROMPT_AI_CONFIGURATION.md)

## 🔒 Security Notes

- All actions require user authentication
- API keys never exposed to client
- Input validation performed
- Rate limiting applied
- Credits checked before processing
- Atomic database transactions

## 🎯 Best Practices

1. **Always check `result.success`** before using data
2. **Handle errors gracefully** with user-friendly messages
3. **Track usage** for analytics and monitoring
4. **Use appropriate diagram types** for code structure
5. **Filter files** to reduce token usage
6. **Test with sample repos** before production use
7. **Monitor credit consumption** to avoid surprises

---

**Need Help?**

- Check the [Quick Start Guide](../../CODE2PROMPT_QUICK_START.md)
- Review [complete examples](../../examples/code2prompt-llm-example.ts)
- See [troubleshooting guide](../../CODE2PROMPT_AI_CONFIGURATION.md#troubleshooting)

