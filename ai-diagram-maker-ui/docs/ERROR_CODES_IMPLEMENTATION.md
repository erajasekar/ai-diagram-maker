# Error Codes Implementation

## Overview
Added structured error codes to all error responses for better debugging, support, and user communication. Error codes are now displayed in toast notifications alongside user-friendly error messages.

## Error Code Format

Error codes follow a consistent naming pattern:
- **ALL_CAPS_WITH_UNDERSCORES**
- **Descriptive and specific**
- **Categorized by error type**

## Complete Error Code Reference

### Authentication Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `AUTH_REQUIRED` | Unauthorized | User must be logged in to generate prompts from code |
| `API_AUTH_FAILED` | Authentication Issue | Trouble connecting to code analysis service (temporary) |

### Validation Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `MISSING_REPO_URL` | Invalid request | Repository URL is required |
| `MISSING_DIAGRAM_TYPE` | Invalid request | Diagram type is required |
| `INVALID_URL` | URL Doesn't Look Right | Repository URL format is incorrect |

### Repository Access Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `REPO_ACCESS_DENIED` | Can't Access Repository | Repository is private or restricted |
| `REPO_NOT_FOUND` | Repository Not Found | GitHub repository could not be found |
| `VALIDATION_ERROR` | Invalid Request | Request has validation errors (422) |

### Rate Limiting & Service Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `RATE_LIMIT_EXCEEDED` | Taking a Quick Break | Too many requests, wait 2-3 minutes |
| `SERVICE_UNAVAILABLE` | Service Temporarily Down | Code analysis service is experiencing issues |
| `REQUEST_TIMEOUT` | Taking Longer Than Expected | Repository is too large or taking too long |

### Network Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `NETWORK_ERROR` | Connection Problem | Unable to connect to servers |

### Processing Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `CODE_ANALYSIS_ERROR` | Something Went Wrong | Generic code analysis error |
| `DIAGRAM_GENERATION_ERROR` | Couldn't Generate Diagram | Failed to generate diagram from code |
| `PROCESSING_TIMEOUT` | Processing Taking Too Long | Code analysis took too long |
| `INSUFFICIENT_CREDITS` | Out of Credits | User has no credits remaining |

### Generic Errors
| Error Code | Title | Description |
|------------|-------|-------------|
| `UNKNOWN_ERROR` | Oops, Something Unexpected Happened | Unexpected error in generatePromptFromCode |
| `UNEXPECTED_ERROR` | Oops, Something Went Wrong | Unexpected error in generateDiagramPromptFromCode |

## Toast Notification Format

Error codes are displayed in the toast notification title in parentheses:

```
Title: "Repository Not Found (REPO_NOT_FOUND)"
Description: "We couldn't find that repository. Please double-check the URL..."
```

### Examples

**Rate Limit:**
```
Title: "Taking a Quick Break (RATE_LIMIT_EXCEEDED)"
Description: "You've made quite a few requests! Please wait 2-3 minutes..."
```

**Service Down:**
```
Title: "Service Temporarily Down (SERVICE_UNAVAILABLE)"
Description: "Our code analysis service is taking a short break..."
```

**Repository Not Found:**
```
Title: "Repository Not Found (REPO_NOT_FOUND)"
Description: "We couldn't find that repository. Please double-check the URL..."
```

## Implementation Details

### Type Definitions

**`/src/types/code2prompt.ts`**
```typescript
export interface GeneratePromptResult {
  success: boolean;
  prompt?: string;
  metadata?: ApiPromptMetadata;
  error?: string;
  errorCode?: string;  // ← Added
  details?: string;
}
```

**`/src/app/actions/code2prompt-actions.ts`**
```typescript
export interface GenerateDiagramPromptFromCodeResult {
  success: boolean;
  diagramPrompt?: string;
  tokensUsed?: { ... };
  creditsUsed?: number;
  costUsd?: number;
  processingTime?: number;
  error?: string;
  errorCode?: string;  // ← Added
  details?: string;
}
```

### Server Action Updates

All error returns now include `errorCode`:

```typescript
return {
  success: false,
  error: 'Repository Not Found',
  errorCode: 'REPO_NOT_FOUND',
  details: 'We couldn\'t find that repository...',
}
```

### Client-Side Display

**`/src/components/DiagramChatPage.tsx`**
```typescript
const errorTitle = result.errorCode 
  ? `${result.error || 'Failed to Generate Diagram'} (${result.errorCode})`
  : result.error || 'Failed to Generate Diagram';

toast.error(errorTitle, {
  description: result.details || 'An error occurred...',
  duration: 6000,
});
```

## Benefits

### For Users
- **Clear Error Identification**: Error codes help identify specific issues
- **Better Communication**: Can reference error codes when contacting support
- **Consistent Experience**: Same error always has same code

### For Support Teams
- **Quick Diagnosis**: Error codes immediately identify the issue type
- **Better Tracking**: Can track frequency of specific error types
- **Efficient Resolution**: Know exactly what went wrong without asking

### For Developers
- **Easy Debugging**: Error codes in logs help trace issues
- **Analytics**: Can track which errors occur most frequently
- **Documentation**: Error codes serve as documentation

## Usage in Support

When users contact support, they can provide the error code:

**User**: "I'm getting an error when trying to analyze my repository"
**Support**: "What error code did you see?"
**User**: "REPO_NOT_FOUND"
**Support**: "That means the repository URL couldn't be found. Let's verify the URL..."

## Error Code Naming Conventions

### Pattern
```
[CATEGORY]_[SPECIFIC_ERROR]
```

### Categories
- `AUTH_` - Authentication/authorization errors
- `REPO_` - Repository-related errors
- `MISSING_` - Validation errors for missing data
- `INVALID_` - Validation errors for invalid data
- `NETWORK_` - Network connectivity errors
- `SERVICE_` - Service availability errors
- `PROCESSING_` - Processing/timeout errors
- No prefix - Generic errors (UNKNOWN_ERROR, UNEXPECTED_ERROR)

### Guidelines
1. Use descriptive names that explain the error
2. Keep them concise but clear
3. Use consistent naming patterns
4. Avoid abbreviations unless very common
5. Make them searchable in logs

## Testing Error Codes

### Test Scenarios

1. **REPO_NOT_FOUND**: Enter non-existent repository URL
2. **REPO_ACCESS_DENIED**: Try to access private repository
3. **INVALID_URL**: Enter malformed URL
4. **RATE_LIMIT_EXCEEDED**: Make many rapid requests
5. **SERVICE_UNAVAILABLE**: Simulate service downtime
6. **NETWORK_ERROR**: Disconnect internet
7. **REQUEST_TIMEOUT**: Use very large repository
8. **INSUFFICIENT_CREDITS**: Test with zero credits

### Verification Checklist
- ✅ Error code appears in toast notification
- ✅ Error code is logged to console
- ✅ Error code matches the actual error type
- ✅ User-friendly message accompanies error code
- ✅ Error code is consistent across multiple occurrences

## Future Enhancements

1. **Error Code Documentation Page**: Public page listing all error codes
2. **Error Analytics Dashboard**: Track error frequency and patterns
3. **Automatic Error Reporting**: Send error codes to monitoring service
4. **Smart Suggestions**: Provide specific solutions based on error code
5. **Error Code Search**: Allow users to search for error codes in help docs
6. **Localization**: Translate error messages while keeping codes consistent

## Monitoring & Analytics

### Recommended Metrics
- Error frequency by code
- Time to resolution by error type
- User retry rate after specific errors
- Geographic distribution of errors
- Time-based patterns (peak error times)

### Example Analytics Query
```sql
SELECT 
  errorCode,
  COUNT(*) as occurrences,
  AVG(retryCount) as avg_retries
FROM error_logs
WHERE timestamp > NOW() - INTERVAL '7 days'
GROUP BY errorCode
ORDER BY occurrences DESC;
```

## Conclusion

Error codes provide a structured, consistent way to identify and communicate errors. They improve the experience for users, support teams, and developers while enabling better monitoring and analytics.

The format `"Error Title (ERROR_CODE)"` balances user-friendliness with technical precision, making errors both understandable and debuggable.
