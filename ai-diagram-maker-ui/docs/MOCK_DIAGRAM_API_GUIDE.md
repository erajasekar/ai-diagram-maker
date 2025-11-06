# Mock Support for Diagram Generation API

## Overview

Mock support has been added to the diagram generation service, allowing you to test the API without consuming LLM credits or making actual API calls. This reuses the existing mock infrastructure from the chat service.

## How It Works

### Architecture

The implementation follows the same pattern as the chat service:

1. **MockResponseService** - Central service for all mock operations
   - `isMockModeEnabled()` - Checks if mocking is enabled via env
   - `generateNonStreamingMockResponse()` - New method for API diagram generation
   - `generateMockResponse()` - Existing method for streaming chat responses

2. **DiagramGenerationService** - Enhanced with mock support
   - Checks mock mode before making LLM calls
   - Falls back to real LLM only when mock mode is disabled
   - Reuses the same D2 compilation flow for both mock and real responses

### Flow Comparison

**Real Mode (ENABLE_MOCK_RESPONSES=false)**:
```
User Prompt → Credit Check → LLM Call → Extract D2 → Compile SVG → Return
```

**Mock Mode (ENABLE_MOCK_RESPONSES=true)**:
```
User Prompt → Find Mock → Extract D2 → Compile SVG → Return
```

## Configuration

### Enable Mock Mode

Set the environment variable in your `.env` file:

```bash
ENABLE_MOCK_RESPONSES=true
```

### Disable Mock Mode (Production)

```bash
ENABLE_MOCK_RESPONSES=false
```

## Mock Responses

All mock responses are defined in `src/lib/mocks/mock-responses.ts`. The same mocks are shared between:
- Chat interface (`/api/chat`)
- Diagram generation API (`/api/v1/diagrams/generate`)

### Existing Mock Scenarios

1. **create-simple-diagram** - Simple flowchart
2. **create-architecture-diagram** - System architecture
3. **modify-existing-diagram** - Diagram modifications
4. **general-question** - Non-diagram questions
5. **test-invalid-d2** - Invalid D2 for testing error handling
6. **autofix-d2** - Auto-fix scenarios

## Usage Example

### API Request (Mock Mode Enabled)

```typescript
// POST /api/v1/diagrams/generate
{
  "userPrompt": "create a simple flowchart",
  "diagramType": "flowchart",
  "userId": "user_123"
}

// Response (uses mock from mock-responses.ts)
{
  "success": true,
  "svg": "<svg>...</svg>",
  "d2Code": "Start: { shape: oval }..."
}
```

### Console Output

```
=== MOCK MODE: Generating mock diagram ===
=== Mock Diagram Generation Started ===
Enhanced prompt: create a simple flowchart...
=== MOCK MODE ENABLED (Non-Streaming) ===
User prompt: create a simple flowchart...
Using mock response: create-simple-diagram
=== Mock Response Received ===
Mock ID: create-simple-diagram
Response length: 456
D2 code extracted: Yes
=== Compiling Mock D2 to SVG ===
=== Mock Diagram Generation Successful ===
SVG length: 1234
Mock ID used: create-simple-diagram
```

## Key Features

### 1. Zero Duplication
- Reuses `MockResponseService` from chat service
- Shares same `mock-responses.ts` configuration
- Common D2 extraction and compilation logic

### 2. Environment-Based Control
- Single env variable controls all mocking
- No code changes needed to switch modes
- Safe for production deployment

### 3. Consistent Behavior
- Mock responses go through same D2 compilation
- Same error handling and validation
- Identical response format

### 4. Development Benefits
- No LLM costs during development
- Predictable, repeatable responses
- Easy to test edge cases

## Code Changes Summary

### `src/lib/server/mock-response-service.ts`

**Added:**
- `NonStreamingMockResult` interface
- `generateNonStreamingMockResponse()` method
- `extractD2CodeFromMock()` private method

### `src/lib/server/diagram-generation-service.ts`

**Added:**
- Import of `MockResponseService`
- Mock mode check in `generateDiagram()`
- `generateMockDiagram()` private method

**Modified:**
- Moved prompt enhancement before mock check
- Credit validation only for real API calls

## Testing

### Test Mock Mode

1. Set `ENABLE_MOCK_RESPONSES=true` in `.env`
2. Make API request with any prompt from mock-responses.ts
3. Verify no LLM calls are made
4. Check logs for "MOCK MODE" indicators

### Test Real Mode

1. Set `ENABLE_MOCK_RESPONSES=false` in `.env`
2. Make same API request
3. Verify LLM calls are made
4. Credits are consumed

## Adding New Mocks

To add new mock scenarios for diagram generation:

1. Edit `src/lib/mocks/mock-responses.ts`
2. Add new entry to `MOCK_RESPONSES` array:

```typescript
{
  id: "my-new-mock",
  prompt: "create a database diagram",
  response: `I'll create a database diagram for you.

\`\`\`d2
database: {
  shape: cylinder
  users: { shape: rectangle }
  posts: { shape: rectangle }
}
\`\`\`

This shows a simple database structure.`,
  delayMs: 100
}
```

3. Both chat and API will automatically use it

## Notes

- Mock mode skips credit validation (useful for testing)
- D2 compilation still runs (validates mock responses)
- Same mock responses work for both streaming and non-streaming
- Mock context tracking works across both services

