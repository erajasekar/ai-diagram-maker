# Mock Response Setup for Testing

This document explains how to enable mock responses to avoid LLM costs during testing.

## Environment Configuration

Add this environment variable to enable mock mode:

```bash
ENABLE_MOCK_RESPONSES=true
```

## How It Works

When `ENABLE_MOCK_RESPONSES=true` is set:

1. The chat API route (`/src/app/api/chat/route.ts`) will bypass actual LLM calls
2. Instead, it uses predefined mock responses from `/src/lib/mock-responses.ts`
3. Mock responses include realistic streaming with tool calls (like `d2_oracle_set`)
4. The frontend receives the same format as real LLM responses

## Available Mock Responses

The system includes several predefined mock responses:

- **"create a simple flowchart"** - Returns a basic D2 flowchart
- **"create a system architecture diagram"** - Returns a web architecture diagram  
- **"add a load balancer"** - Modifies existing diagram (for testing diagram modifications)
- **"what is d2"** - General informational response
- **Default response** - Used when no specific match is found

## Adding New Mock Responses

Edit `/src/lib/mock-responses.ts` and add new entries to the `MOCK_RESPONSES` array:

```typescript
{
  id: "your-mock-id",
  prompt: "user prompt to match",
  response: "AI response text with D2 code blocks",
  toolCalls: [
    {
      toolName: "d2_oracle_set",
      args: { d2Code: "your d2 code here" },
      result: { success: true }
    }
  ],
  delayMs: 300 // Optional streaming delay
}
```

## Testing

1. Set `ENABLE_MOCK_RESPONSES=true` in your environment
2. Start your development server
3. Use the chat interface - it will now use mock responses
4. Check console logs for "=== MOCK MODE ENABLED ===" confirmation

## Benefits

- **Zero LLM costs** during development and testing
- **Consistent responses** for automated testing
- **Faster development** - no network calls to LLM providers
- **Offline development** - works without internet connection
- **Realistic streaming** - maintains the same UX as real responses

## Production Usage

Never set `ENABLE_MOCK_RESPONSES=true` in production. The default behavior (when not set or set to `false`) uses real LLM providers.
