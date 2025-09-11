# Message Metadata Implementation

## Overview

This document outlines the implementation of custom UIMessage types with metadata support for token usage, cost, and execution information in the AI Diagram Maker application.

## Implementation Details

### 1. Type Definitions (`src/types/chat.ts`)

Created a comprehensive type system for message metadata:

- **MessageMetadata**: Zod schema and TypeScript type for runtime validation
- **CustomUIMessage**: Extended UIMessage type with strongly-typed metadata
- **Utility functions**: Helper functions for creating, updating, and validating metadata

#### Key Features:
- ✅ **Token Usage**: Total, input, output, and cached input tokens
- ✅ **Cost Information**: Input cost, output cost, total cost with pricing validation
- ✅ **Execution Metrics**: Timing information and model details
- ✅ **Tool Information**: Tool call counts and execution results
- ✅ **Diagram Context**: Diagram ID and D2 code detection
- ✅ **Runtime Validation**: Zod schema ensures type safety at runtime

#### Metadata Fields:
```typescript
{
  // Timing
  createdAt?: number;
  executionTime?: number;
  
  // Model information
  model?: string;
  provider?: 'anthropic' | 'openai';
  
  // Token usage
  totalTokens?: number;
  inputTokens?: number;
  outputTokens?: number;
  cachedInputTokens?: number;
  
  // Cost information
  totalCost?: number;
  inputCost?: number;
  outputCost?: number;
  pricingFound?: boolean;
  
  // Tool execution
  toolCallsCount?: number;
  toolResultsCount?: number;
  
  // Response details
  finishReason?: string;
  responseLength?: number;
  
  // Diagram-specific
  diagramId?: string;
  hasD2Code?: boolean;
  
  // Tracking
  sequenceId?: number;
}
```

### 2. Server-Side Implementation (`src/app/api/chat/route.ts`)

Enhanced the chat API to include metadata in responses:

#### Changes Made:
- ✅ Added `CustomUIMessage` import and type annotations
- ✅ Implemented `messageMetadata` callback in `toUIMessageStreamResponse`
- ✅ Added metadata for 'start' and 'finish' stream parts
- ✅ Integrated existing cost calculation logic with metadata
- ✅ Fixed TypeScript issues with MCP tool processing

#### Metadata Flow:
1. **Stream Start**: Creates initial metadata with model info and diagram context
2. **Stream Finish**: Adds comprehensive execution data including:
   - Token usage from `part.totalUsage`
   - Cost calculation using existing `calculateLLMCost` function
   - Execution timing from request start to finish
   - Model and provider information

### 3. Client-Side Implementation (`src/components/AuthenticatedChatPage.tsx`)

Updated the chat interface to display metadata:

#### Changes Made:
- ✅ Added `CustomUIMessage` type to `useChat` hook
- ✅ Created `renderMessageMetadata` function for metadata display
- ✅ Added metadata rendering to assistant messages
- ✅ Imported necessary icons for metadata display

#### UI Features:
- **Model Information**: Shows which AI model was used
- **Token Usage**: Displays total token count with formatting
- **Cost Display**: Shows cost in USD with 4 decimal precision
- **Execution Time**: Shows timing in seconds with 1 decimal place
- **Tool Usage**: Indicates when tools were executed
- **Responsive Design**: Compact metadata display that doesn't interfere with chat

### 4. Visual Metadata Display

The metadata is displayed as a compact footer below assistant messages:

```
┌─────────────────────────────────────┐
│ Assistant Response Content          │
├─────────────────────────────────────┤
│ 🖥️ claude-3-5-sonnet  T 1,234      │
│ 💲 $0.0123  ⏱️ 2.1s  ⚙️ 3         │
└─────────────────────────────────────┘
```

## Key Benefits

### 1. **Transparency**
- Users can see exactly what resources their requests consume
- Clear visibility into AI model performance and costs

### 2. **Type Safety**
- Compile-time and runtime validation ensures data integrity
- Clear interfaces prevent metadata corruption

### 3. **Maintainability**
- Modular type definitions in separate file
- Utility functions for consistent metadata handling
- Clear separation of concerns

### 4. **Extensibility**
- Easy to add new metadata fields
- Zod schema provides automatic validation
- Type-safe updates and modifications

## Code Organization

```
src/
├── types/
│   └── chat.ts                    # Type definitions and utilities
├── app/api/chat/
│   └── route.ts                   # Server-side metadata implementation
└── components/
    └── AuthenticatedChatPage.tsx  # Client-side metadata display
```

## Usage Examples

### Server-side metadata creation:
```typescript
return createMessageMetadata({
  model: 'claude-3-5-sonnet',
  provider: 'anthropic',
  totalTokens: 1234,
  totalCost: 0.0123,
  executionTime: 2100
});
```

### Client-side metadata access:
```typescript
if (hasMessageMetadata(message)) {
  const tokens = message.metadata?.totalTokens;
  const cost = message.metadata?.totalCost;
  // ... use metadata
}
```

## Testing

The implementation has been tested for:
- ✅ TypeScript compilation without errors
- ✅ Zod schema validation
- ✅ Proper metadata flow from server to client
- ✅ UI rendering of metadata information
- ✅ Graceful handling of missing metadata

## Future Enhancements

Potential improvements for future iterations:

1. **Detailed Breakdown**: Separate input/output cost display
2. **Historical Tracking**: Persist metadata for analytics
3. **Usage Limits**: Warning when approaching cost/token limits
4. **Performance Insights**: Response time comparisons
5. **Export Functionality**: Download conversation metadata as CSV/JSON

## Conclusion

This implementation provides a robust, type-safe solution for passing token usage, cost, and execution information as message metadata to the client. The code is well-organized, easily maintainable, and follows best practices for TypeScript and React development.
