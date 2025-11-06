# Response Error Handling Fix

## Problem

The error toast was showing the generic technical error message:
```
"Something Went Wrong"
"Response returned an error code"
```

Instead of the user-friendly error messages we created.

## Root Cause

The Code2Prompt API client throws a `ResponseError` when the API returns a non-200 status code. Our error handling was only checking the error message string, which was always the generic "Response returned an error code", instead of:

1. Extracting the actual HTTP status code
2. Reading the response body for detailed error information

## Solution

Enhanced the error handling in `/src/app/actions/code2prompt-actions.ts` to:

### 1. Extract HTTP Status Code
```typescript
let statusCode: number | undefined
let responseBody: any

if (error && typeof error === 'object' && 'response' in error) {
  const response = (error as any).response
  if (response) {
    statusCode = response.status
    // Try to extract response body if available
    try {
      if (response.json && typeof response.json === 'function') {
        responseBody = await response.json()
      }
    } catch (e) {
      // Ignore JSON parsing errors
    }
  }
}
```

### 2. Check Status Code First
Updated all error condition checks to prioritize status code:

**Before:**
```typescript
if (errorMessage.includes('404') || errorMessage.includes('not found')) {
```

**After:**
```typescript
if (statusCode === 404 || errorMessage.includes('404') || errorMessage.includes('not found')) {
```

### 3. Extract Meaningful Error Details
For generic errors, try to extract meaningful messages from the response body:

```typescript
let userFriendlyDetails = 'We encountered an unexpected issue...'

if (responseBody) {
  if (responseBody.detail) {
    userFriendlyDetails = responseBody.detail
  } else if (responseBody.message) {
    userFriendlyDetails = responseBody.message
  } else if (responseBody.error) {
    userFriendlyDetails = responseBody.error
  }
}
```

### 4. Dynamic Error Codes
For unhandled status codes, generate dynamic error codes:

```typescript
errorCode: statusCode ? `HTTP_${statusCode}` : 'CODE_ANALYSIS_ERROR'
```

## Error Handling Flow

```
API Call Fails
    ↓
Extract Response Object
    ↓
Get Status Code (e.g., 404, 500)
    ↓
Parse Response Body (JSON)
    ↓
Check Status Code Against Known Errors
    ↓
If Match: Return User-Friendly Message
    ↓
If No Match: Extract Error from Response Body
    ↓
Return Generic Error with Extracted Details
```

## Status Code Mapping

| Status Code | Error Code | User-Friendly Title |
|-------------|------------|---------------------|
| 401 | API_AUTH_FAILED | Authentication Issue |
| 403 | REPO_ACCESS_DENIED | Can't Access Repository |
| 404 | REPO_NOT_FOUND | Repository Not Found |
| 422 | VALIDATION_ERROR | Invalid Request |
| 429 | RATE_LIMIT_EXCEEDED | Taking a Quick Break |
| 500 | SERVICE_UNAVAILABLE | Service Temporarily Down |
| 502 | SERVICE_UNAVAILABLE | Service Temporarily Down |
| 503 | SERVICE_UNAVAILABLE | Service Temporarily Down |
| Other | HTTP_{code} | Something Went Wrong |

## Example Error Responses

### Repository Not Found (404)
```
Toast:
  Title: "Repository Not Found (REPO_NOT_FOUND)"
  Description: "We couldn't find that repository. Please double-check 
                the URL and make sure the repository exists on GitHub..."

Console:
  Status Code: 404
  Response Body: { detail: "Repository not found" }
```

### Validation Error (422)
```
Toast:
  Title: "Invalid Request (VALIDATION_ERROR)"
  Description: "Invalid repository URL format"  ← From response body

Console:
  Status Code: 422
  Response Body: { detail: "Invalid repository URL format" }
```

### Service Error (500)
```
Toast:
  Title: "Service Temporarily Down (SERVICE_UNAVAILABLE)"
  Description: "Our code analysis service is taking a short break. 
                We're working on it! Please try again in 5-10 minutes..."

Console:
  Status Code: 500
  Response Body: { error: "Internal server error" }
```

### Unknown Error with Response Body
```
Toast:
  Title: "Something Went Wrong (HTTP_422)"
  Description: "Invalid repository URL format"  ← From response body

Console:
  Status Code: 422
  Response Body: { detail: "Invalid repository URL format" }
```

## Benefits

### Before Fix
- ❌ Generic "Response returned an error code" message
- ❌ No status code information
- ❌ No response body details
- ❌ Confusing for users and support

### After Fix
- ✅ User-friendly error messages based on status code
- ✅ Extracts detailed error information from API
- ✅ Provides actionable guidance
- ✅ Includes error codes for support
- ✅ Logs detailed information for debugging

## Testing

### Test Scenarios

1. **404 Error**: Try non-existent repository
   - Should show: "Repository Not Found (REPO_NOT_FOUND)"
   
2. **403 Error**: Try private repository
   - Should show: "Can't Access Repository (REPO_ACCESS_DENIED)"
   
3. **500 Error**: Simulate server error
   - Should show: "Service Temporarily Down (SERVICE_UNAVAILABLE)"
   
4. **Unknown Error**: Trigger unexpected status code
   - Should show: "Something Went Wrong (HTTP_{code})"
   - Should include error details from response body

### Verification Checklist
- ✅ Status code is extracted correctly
- ✅ Response body is parsed (if JSON)
- ✅ User-friendly message is displayed
- ✅ Error code includes status code
- ✅ Console logs show detailed information
- ✅ No "Response returned an error code" in toast

## Debugging

### Console Output
The enhanced error handling logs detailed information:

```javascript
console.error('Error generating prompt from code:', error)
console.error('Status Code:', 404)
console.error('Response Body:', { 
  detail: "Repository not found",
  repository_url: "https://github.com/user/repo"
})
```

### Error Object Structure
```typescript
{
  success: false,
  error: "Repository Not Found",
  errorCode: "REPO_NOT_FOUND",
  details: "We couldn't find that repository..."
}
```

## Future Enhancements

1. **Structured Error Responses**: Define standard error response format with API team
2. **Error Translation**: Map API error codes to user-friendly messages
3. **Retry Logic**: Automatically retry for transient errors (500, 502, 503)
4. **Error Analytics**: Track error types and frequencies
5. **Custom Error Pages**: Create dedicated error pages for common issues

## Related Files

- `/src/app/actions/code2prompt-actions.ts` - Enhanced error handling
- `/src/components/DiagramChatPage.tsx` - Toast display
- `/src/types/code2prompt.ts` - Error result types
- `/ERROR_CODES_IMPLEMENTATION.md` - Error code reference
- `/EMPATHETIC_ERROR_MESSAGES.md` - Error message guidelines

## Conclusion

This fix ensures that users always see meaningful, actionable error messages instead of generic technical errors. By extracting the HTTP status code and response body, we can provide context-specific guidance and better support for troubleshooting issues.

The error handling now follows a clear hierarchy:
1. Check status code for known errors
2. Extract error details from response body
3. Fall back to generic user-friendly message
4. Always include error code for support reference
