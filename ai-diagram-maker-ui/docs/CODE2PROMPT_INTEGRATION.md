# Code2Prompt Integration Guide

This guide explains how to use the Code2Prompt server action to generate diagram prompts from source code repositories.

## Overview

The `generatePromptFromCode` server action integrates with the Code2Prompt API to analyze source code from Git repositories and generate structured prompts optimized for AI-based diagram generation.

## Environment Configuration

Add the following environment variables to your `.env` file:

```bash
# Code2Prompt API Configuration
CODE2PROMPT_SERVER_URL=https://your-code2prompt-server.com
CODE2PROMPT_SERVER_API_KEY=your-api-key-here
```

## Usage

### Basic Example

```typescript
import { generatePromptFromCode } from '@/app/actions/code2prompt-actions'
import { DiagramType } from '@/code2prompt-api-client'

// Generate a sequence diagram prompt from a GitHub repository
const result = await generatePromptFromCode({
  repositoryUrl: 'https://github.com/erajasekar/Simple-Banking-System',
  diagramType: DiagramType.Sequence,
  config: {
    includePatterns: ['*.py'],
  },
})

if (result.success) {
  console.log('Generated prompt:', result.prompt)
  console.log('Metadata:', result.metadata)
} else {
  console.error('Error:', result.error, result.details)
}
```

### With All Options

```typescript
import { generatePromptFromCode } from '@/app/actions/code2prompt-actions'
import { DiagramType } from '@/code2prompt-api-client'

const result = await generatePromptFromCode({
  repositoryUrl: 'https://github.com/username/repo',
  diagramType: DiagramType.Flowchart,
  
  // Optional: GitHub access token for private repos
  accessToken: 'ghp_your_github_token',
  
  // Optional: Specific branch
  branch: 'main',
  
  // Optional: Custom instructions for the prompt
  customInstructions: 'Focus on the authentication flow',
  
  // Optional: Configuration for code analysis
  config: {
    includePatterns: ['*.ts', '*.tsx'],
    excludePatterns: ['node_modules/**', '*.test.ts'],
    lineNumbers: true,
    suppressComments: false,
    maxFiles: 50,
  },
})
```

## Diagram Types

The following diagram types are supported:

- `DiagramType.Flowchart` - Process flow diagrams
- `DiagramType.Sequence` - Sequence/interaction diagrams
- `DiagramType.Erd` - Entity-relationship diagrams
- `DiagramType.Uml` - UML class diagrams

## Configuration Options

The `config` parameter accepts a `ModelConfiguration` object from the API client with the following options:

### `includePatterns` (optional)
Array of glob patterns to include specific files:
- `['*.py']` - Only Python files
- `['*.ts', '*.tsx']` - TypeScript and TSX files
- `['src/**/*.js']` - JavaScript files in src directory

### `excludePatterns` (optional)
Array of glob patterns to exclude files:
- `['node_modules/**']` - Exclude node_modules
- `['*.test.ts']` - Exclude test files
- `['dist/**', 'build/**']` - Exclude build directories

### `lineNumbers` (optional)
Boolean to include line numbers in the code output (default: false)

### `suppressComments` (optional)
Boolean to strip comments from code (default: false)

### `maxFiles` (optional)
Maximum number of files to process (default: unlimited)

**Note**: All types are imported from the generated API client (`@/code2prompt-api-client`), ensuring type safety and consistency.

## Response Structure

### Success Response

```typescript
{
  success: true,
  prompt: "Generated prompt text...",
  metadata: {
    filesAnalyzed: 15,
    totalLines: 1234,
    diagramType: "sequence",
    // ... other metadata
  }
}
```

### Error Response

```typescript
{
  success: false,
  error: "Error type",
  details: "Detailed error message"
}
```

## Error Handling

The action handles various error scenarios:

- **Unauthorized (401/403)**: Invalid or expired API key
- **Not Found (404)**: Repository not found or inaccessible
- **Rate Limit (429)**: Too many requests to Code2Prompt service
- **Service Unavailable (500/502/503)**: Code2Prompt service is down

Example error handling:

```typescript
const result = await generatePromptFromCode({
  repositoryUrl: 'https://github.com/user/repo',
  diagramType: DiagramType.Sequence,
})

if (!result.success) {
  switch (result.error) {
    case 'Unauthorized':
      console.error('Authentication failed')
      break
    case 'Authentication failed':
      console.error('Invalid API key')
      break
    case 'Resource not found':
      console.error('Repository not found')
      break
    case 'Rate limit exceeded':
      console.error('Too many requests, try again later')
      break
    case 'Service unavailable':
      console.error('Service is down, try again later')
      break
    default:
      console.error('Unknown error:', result.details)
  }
}
```

## Integration with Diagram Generation

You can use the generated prompt directly with your diagram generation flow:

```typescript
import { generatePromptFromCode } from '@/app/actions/code2prompt-actions'
import { DiagramType } from '@/code2prompt-api-client'

// Step 1: Generate prompt from code
const promptResult = await generatePromptFromCode({
  repositoryUrl: 'https://github.com/user/repo',
  diagramType: DiagramType.Sequence,
  config: {
    includePatterns: ['*.py'],
  },
})

if (promptResult.success && promptResult.prompt) {
  // Step 2: Use the prompt to generate a diagram
  // (integrate with your existing diagram generation logic)
  const diagram = await generateDiagram({
    userPrompt: promptResult.prompt,
    diagramType: 'sequence',
  })
}
```

## Validation

To check if Code2Prompt is properly configured:

```typescript
import { validateCode2PromptConfig } from '@/app/actions/code2prompt-actions'

const validation = await validateCode2PromptConfig()

if (!validation.isValid) {
  console.error('Configuration error:', validation.error)
}
```

## Security Notes

1. **Authentication Required**: Users must be logged in to use this action
2. **API Key Security**: The API key is stored server-side and never exposed to the client
3. **Private Repositories**: Use GitHub access tokens for private repositories
4. **Rate Limiting**: The Code2Prompt service may have rate limits

## Example Payload

The server action sends the following payload to the Code2Prompt API:

```json
{
  "source": {
    "type": "repository",
    "url": "https://github.com/erajasekar/Simple-Banking-System",
    "access_token": null,
    "branch": "main"
  },
  "diagram_type": "sequence",
  "custom_instructions": null,
  "config": {
    "include_patterns": ["*.py"],
    "exclude_patterns": null,
    "line_numbers": false,
    "suppress_comments": false,
    "max_files": null
  }
}
```
