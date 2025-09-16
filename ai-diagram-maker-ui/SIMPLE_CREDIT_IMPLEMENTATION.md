# SWR-Only Credit Implementation

## Overview

This is a clean, SWR-based credit validation system that checks if users have remaining credits. Uses database optimization on the server side and SWR for client-side state management and cache synchronization.

## Core Implementation

### 1. Simple Credit Validation Service (Server-side)
```typescript
// Just check if user has any credits
const hasCredits = await SimpleCreditValidationService.hasCreditsRemaining(userId);

if (!hasCredits) {
  return SimpleCreditValidationService.createNoCreditsResponse();
}
```

### 2. Optimized Database Query
```sql
-- Single, fast query
SELECT totalCreditsLimit, totalCreditsUsed, billingCycleEndDate 
FROM UserCreditBalance 
WHERE userId = ?;

-- Simple calculation: remaining = limit - used > 0
```

## SWR Integration & Synchronization

### How SWR Syncs with Credit Updates

**The Credit Update Flow:**
1. User sends chat message → Server validates credits
2. AI processes request → Generates response  
3. Diagram saved → Credits consumed in database (`createDiagramConversation`)
4. **SWR sync triggered** → Cache invalidated automatically
5. UI updates → Fresh credit data displayed

### Client-Side Hooks
```typescript
// Simple credit check for UI
const { hasCredits, isLoading } = useHasCredits();

// Detailed information for display  
const { remainingCredits, isLoading } = useCreditDetails();

// For action buttons
const { canPerform, refreshCredits } = useCanPerformAction();
```

### Usage in Components
```tsx
function ChatButton() {
  const { hasCredits, isLoading } = useHasCredits();
  
  return (
    <button 
      disabled={!hasCredits || isLoading}
      onClick={sendMessage}
    >
      {hasCredits ? 'Send Message' : 'No Credits'}
    </button>
  );
}
```

### Automatic Cache Synchronization
```typescript
// After diagram is saved with credit consumption
if (result.data.conversation.creditsConsumed > 0) {
  console.log(`💳 Credits consumed: ${result.data.conversation.creditsConsumed}, syncing cache...`);
  CreditSyncService.invalidateCreditCache(); // SWR cache refreshed
}
```

## API Endpoints

- `GET /api/credits/check` - Simple boolean check
- `GET /api/credits/details` - Detailed credit information with remaining count

## Credit Sync Service

### CreditSyncService Functions
```typescript
// Invalidate cache after credits consumed
CreditSyncService.invalidateCreditCache();

// Optimistically update UI before server confirmation (optional)
CreditSyncService.optimisticallyUpdateCredits(creditsUsed);

// Force refresh from server
CreditSyncService.refreshCreditData();
```

## How SWR Synchronization Works

### 1. **Credit Consumption Flow**
```
User Chat → Credit Check → AI Processing → Diagram Save → Credit Update → SWR Sync
     ↑                                                                        ↓
     └─────────────────── Fresh Credit Data ←─────────────────────────────────┘
```

### 2. **SWR Cache Lifecycle**
- **Initial Load**: SWR fetches `/api/credits/check` 
- **Background Updates**: Refreshes every 30 seconds
- **Focus Revalidation**: Updates when user returns to tab
- **Manual Invalidation**: Triggered after credit consumption
- **Optimistic Updates**: Immediate UI feedback (optional)

### 3. **Multiple Tab Synchronization**
SWR automatically syncs across browser tabs:
- Credits consumed in Tab A → All tabs update automatically
- Window focus triggers revalidation
- Shared cache state across components

## Security Model

1. **Client-side (SWR)**: For UI state only, optimistic defaults
2. **Server-side**: Always validates before processing  
3. **Double validation**: UI shows state, server enforces rules
4. **No sensitive data**: Only boolean/count exposed to client

## Performance Benefits

### Database Optimization
- **Single query**: `SELECT totalCreditsLimit, totalCreditsUsed WHERE userId = ?`
- **Fast calculation**: Simple subtraction vs complex joins
- **Indexed lookups**: Primary key lookup only

### SWR Benefits  
- **Reduced API calls**: Intelligent caching reduces server load
- **Background updates**: Non-blocking refresh
- **Optimistic UX**: Instant feedback for better experience
- **Automatic sync**: No manual cache management needed

### SWR Configuration
```typescript
const { data } = useSWR('/api/credits/check', fetcher, {
  refreshInterval: 30000,      // Refresh every 30 seconds  
  revalidateOnFocus: true,     // Check when tab becomes active
  revalidateOnReconnect: true, // Check when connection restored
  fallbackData: { hasCredits: true } // Optimistic default
});
```

## Implementation Status

✅ **Complete SWR-Only Solution**:
- Simple credit validation service (server-side)
- Chat service integration with early validation
- SWR hooks for client-side state management
- API endpoints for credit checking
- Automatic cache synchronization after credit consumption
- Credit sync service for manual cache control
- Complete documentation and usage examples

## Why This Works Perfectly

### ✅ **SWR Solves Your Requirements**
1. **No complex estimation** - Just boolean check
2. **Database optimized** - Single fast query
3. **Automatic sync** - Credits update UI immediately after consumption
4. **No server-side caching** - SWR handles all client-side optimization
5. **Clean separation** - Server validates, client displays
