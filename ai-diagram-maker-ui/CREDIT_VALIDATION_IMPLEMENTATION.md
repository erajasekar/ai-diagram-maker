# Credit Validation Implementation

## Overview

This implementation provides an optimized credit validation system that efficiently checks user credit balances before processing chat requests, minimizing database queries while ensuring proper credit management.

## Key Components

### 1. CreditValidationService (`src/lib/server/credit-validation-service.ts`)

The main service that handles all credit validation logic:

- **Validation**: Checks if users have sufficient credits before processing
- **Consumption**: Updates credit balance after successful operations
- **Caching**: In-memory caching to reduce DB queries within request lifecycle
- **Error Handling**: Proper error responses for insufficient credits

### 2. Integration in ChatService (`src/lib/server/chat-service.ts`)

Credit validation is integrated at the optimal point in the chat processing flow:

1. **Early Validation**: Credits are checked immediately after authentication, before expensive AI operations
2. **Fail Fast**: Returns 402 Payment Required if insufficient credits
3. **Late Consumption**: Credits are only consumed after successful AI processing

### 3. Supporting Utilities (`src/lib/server/credit-utils.ts`)

Lightweight helper functions for common credit operations:

- Quick credit checks for UI state management
- Operation-specific cost estimation
- Display formatting utilities

## Performance Optimizations

### 1. Early Validation
- Credits are validated before any expensive operations (AI model calls)
- Prevents unnecessary processing for users without sufficient credits

### 2. In-Memory Caching
- 30-second cache for credit balance data within the same request lifecycle
- Reduces repeated DB queries for the same user
- Cache is automatically cleared after credit consumption

### 3. Single DB Query
- One optimized query to fetch complete credit balance information
- Computed fields included for immediate access to remaining credits

### 4. Lazy Credit Updates
- Credits are only consumed after successful AI operations
- Prevents charging users for failed requests

## Usage Examples

### Basic Credit Validation in Chat Route

```typescript
// In your chat API route
const validation = await CreditValidationService.validateCreditsForUser(userId, estimatedCredits);

if (!validation.isValid) {
  return CreditValidationService.createInsufficientCreditsResponse(validation);
}

// Process the request...

// After successful processing
await CreditValidationService.consumeCredits(userId, actualCredits, costUsd);
```

### Quick Credit Check for UI

```typescript
import { hasCreditsRemaining, getRemainingCreditsCount } from '@/lib/server/credit-utils';

// Check if user can perform any action
const canChat = await hasCreditsRemaining(userId);

// Get specific count for display
const remainingCredits = await getRemainingCreditsCount(userId);
```

### Operation-Specific Validation

```typescript
import { canPerformOperation } from '@/lib/server/credit-utils';

// Check if user can generate a diagram
const { canPerform, estimatedCost, remainingCredits } = await canPerformOperation(
  userId, 
  'diagram_generation', 
  messageCount
);
```

## Database Schema Integration

The implementation leverages the existing credit tracking schema:

- `UserCreditBalance`: Current billing cycle tracking
- `UserCreditHistory`: Historical data for completed cycles
- `CreditTopup`: Additional credit purchases

## Error Handling

### Credit Validation Errors

When users have insufficient credits, the system returns:

- **Status Code**: 402 (Payment Required)
- **Error Code**: `INSUFFICIENT_CREDITS`
- **Details**: Remaining credits and total limit information

### Proper Error Response Format

```json
{
  "error": "Insufficient credits",
  "details": "You need 2 credits but only have 1 remaining.",
  "errorCode": "INSUFFICIENT_CREDITS",
  "errorDetails": {
    "remainingCredits": 1,
    "totalCreditsLimit": 1000
  },
  "sequenceId": 1726518374891,
  "timestamp": "2024-09-16T20:32:54.891Z"
}
```

## Configuration Options

### Credit Cost Estimation

The system includes intelligent cost estimation based on:

- Message count and complexity
- Operation type (chat, diagram generation, etc.)
- Historical usage patterns

### Cache Duration

Default cache duration is 30 seconds, configurable via:

```typescript
private static readonly CACHE_DURATION_MS = 30000; // 30 seconds
```

## Monitoring and Logging

The implementation includes comprehensive logging:

- Credit validation results (success/failure)
- Credit consumption tracking
- Performance metrics for cache hits/misses
- Error details for debugging

## Future Enhancements

1. **Distributed Caching**: Replace in-memory cache with Redis for multi-instance deployments
2. **Predictive Costing**: More sophisticated cost estimation based on AI model usage
3. **Credit Reservations**: Reserve credits during processing to prevent race conditions
4. **Usage Analytics**: Detailed tracking for business intelligence

## Security Considerations

- All credit operations are server-side only
- User authentication is required before any credit checks
- Credit balance data is never exposed to client-side code
- Proper error handling prevents information disclosure

## Testing

The implementation is designed to be easily testable:

- Mock services can bypass credit validation in development
- Credit validation can be disabled for testing environments
- Comprehensive error scenarios are covered
