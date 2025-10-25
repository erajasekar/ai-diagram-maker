# Code2Prompt LLM Integration - Quick Start Guide

This guide will help you quickly integrate and use the Code2Prompt LLM feature.

## 🚀 Quick Setup (5 minutes)

### 1. Environment Variables

Add these to your `.env` file:

```bash
# Required: Code2Prompt Service
CODE2PROMPT_SERVER_URL=https://your-code2prompt-service.com
CODE2PROMPT_SERVER_API_KEY=your-api-key

# Optional: Dedicated AI Configuration for Code2Prompt
CODE2PROMPT_AI_PROVIDER=anthropic  # or 'openai'
CODE2PROMPT_ANTHROPIC_API_KEY=sk-ant-xxxxx  # Falls back to ANTHROPIC_API_KEY
CODE2PROMPT_OPENAI_API_KEY=sk-xxxxx  # Falls back to OPENAI_API_KEY
```

### 2. Basic Usage

```typescript
import { generateDiagramFromCode } from '@/app/actions/code2prompt-actions'

// Generate diagram from GitHub repository
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/repo',
  diagramType: 'class',
  workspaceId: 'optional-workspace-id',
})

if (result.success) {
  console.log('Diagram:', result.diagram)
  console.log('Credits used:', result.creditsUsed)
} else {
  console.error('Error:', result.error)
}
```

That's it! You're ready to generate diagrams from code.

## 📚 Common Use Cases

### Use Case 1: Public Repository

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/terrastruct/d2',
  diagramType: 'class',
  selectedPaths: ['d2graph/', 'd2parser/'],
})
```

### Use Case 2: Private Repository

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/private-org/repo',
  diagramType: 'sequence',
  accessToken: process.env.GITHUB_TOKEN,
})
```

### Use Case 3: With Custom Instructions

```typescript
const result = await generateDiagramFromCode({
  repositoryUrl: 'https://github.com/user/auth-service',
  diagramType: 'sequence',
  customInstructions: 'Focus on authentication flow with error handling',
})
```

### Use Case 4: Direct LLM Call

```typescript
import { generateDiagramFromPrompt } from '@/app/actions/code2prompt-llm-actions'

const result = await generateDiagramFromPrompt({
  prompt: 'Create a class diagram for a e-commerce system...',
})
```

## 🎯 Available Diagram Types

- `class` - Class/structure diagrams
- `sequence` - Sequence diagrams
- `component` - Component diagrams
- `erd` - Entity-relationship diagrams

## 💰 Credit System

- **Automatic**: Credits are automatically deducted based on token usage
- **Formula**: 1 credit = 1,000 tokens
- **Tracked**: All usage is tracked in the database
- **Example**: 2,500 tokens = 3 credits

## 🔍 Response Structure

```typescript
{
  success: boolean
  diagram?: string           // Generated D2 diagram code
  prompt?: string           // Generated prompt from code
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
  creditsUsed?: number
  modelUsed?: string
  error?: string
  details?: string
}
```

## ⚠️ Error Handling

```typescript
const result = await generateDiagramFromCode(input)

if (!result.success) {
  // Handle different error types
  switch (result.error) {
    case 'Unauthorized':
      // User needs to log in
      break
    case 'Rate limit exceeded':
      // Too many requests, wait and retry
      break
    case 'Resource not found':
      // Repository doesn't exist
      break
    default:
      // Show error message
      console.error(result.error, result.details)
  }
}
```

## 🔧 Configuration Options

### File Selection

```typescript
{
  selectedPaths: ['src/', 'lib/'],      // Include only these paths
  excludePatterns: [                     // Exclude patterns
    '**/node_modules/**',
    '**/*.test.ts',
    '**/dist/**'
  ]
}
```

### Model Configuration

```typescript
{
  config: {
    filter: 'include',           // 'include' or 'exclude'
    suppressComments: true,      // Remove code comments
    // ... more options
  }
}
```

## 📊 Monitoring Usage

Query token usage:

```sql
SELECT 
  COUNT(*) as total_generations,
  SUM("totalTokens") as total_tokens,
  SUM("creditsUsed") as total_credits,
  AVG("totalTokens") as avg_tokens_per_generation
FROM "DiagramConversation"
WHERE "createdAt" >= NOW() - INTERVAL '30 days';
```

## 🐛 Troubleshooting

### Issue: "Configuration Error"
**Solution**: Check that API keys are set correctly in environment

### Issue: "Rate limit exceeded"
**Solution**: Wait and retry, or upgrade API plan

### Issue: "Resource not found"
**Solution**: Verify repository URL and access permissions

### Issue: Credits not deducting
**Solution**: Check database connection and UserCreditBalance record exists

## 📖 Additional Resources

- **Full Documentation**: [CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md](./CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md)
- **AI Configuration**: [CODE2PROMPT_AI_CONFIGURATION.md](./CODE2PROMPT_AI_CONFIGURATION.md)
- **Examples**: [examples/code2prompt-llm-example.ts](./examples/code2prompt-llm-example.ts)

## 🤝 Support

Need help? Check:
1. [Troubleshooting section](#-troubleshooting)
2. [Full documentation](./CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md)
3. [Example code](./examples/code2prompt-llm-example.ts)
4. Application logs for detailed error messages

## 🎉 Next Steps

1. Test with a simple public repository
2. Try different diagram types
3. Experiment with custom instructions
4. Monitor credit usage
5. Set up error handling in your UI
6. Implement user feedback collection

---

**Ready to generate diagrams from code!** 🚀

For advanced usage and detailed API documentation, see:
- [CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md](./CODE2PROMPT_LLM_IMPLEMENTATION_SUMMARY.md)

