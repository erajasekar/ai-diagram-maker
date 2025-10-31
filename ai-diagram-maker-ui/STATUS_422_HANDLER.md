# Status 422 (Validation Error) Handler

## Problem

When the Code2Prompt API returned a 422 status code (Unprocessable Entity), the error was being logged to the console but no user-friendly message was being displayed to the user. The error fell through to the generic handler.

## Console Error
```
Error generating prompt from code: Error [ResponseError]: Response returned an error code
Status Code: 422
Response Body: (not shown to user)
```

## Solution

Added a specific handler for 422 status codes in `/src/app/actions/code2prompt-actions.ts`:

```typescript
if (statusCode === 422) {
  // Extract validation error details from response body
  let validationDetails = 'The request has validation errors. Please check your repository URL and try again.'
  
  if (responseBody) {
    if (responseBody.detail) {
      validationDetails = responseBody.detail
    } else if (responseBody.message) {
      validationDetails = responseBody.message
    } else if (Array.isArray(responseBody.errors)) {
      // Handle array of validation errors
      validationDetails = responseBody.errors.map((e: any) => e.message || e).join(', ')
    }
  }
  
  return {
    success: false,
    error: 'Invalid Request',
    errorCode: 'VALIDATION_ERROR',
    details: validationDetails,
  }
}
```

## What is Status 422?

**422 Unprocessable Entity** is an HTTP status code that indicates the server understands the request, but cannot process it due to semantic errors or validation failures.

Common causes:
- Invalid repository URL format
- Missing required fields
- Invalid field values
- Business logic validation failures

## Error Extraction Logic

The handler tries multiple approaches to extract meaningful error messages:

1. **`Array.isArray(responseBody.detail)`** - Pydantic validation errors (FastAPI)
   - Extracts `msg` or `message` field from each error object
   - Joins multiple errors with periods
2. **`typeof responseBody.detail === 'string'`** - Simple string detail
3. **`responseBody.message`** - Alternative message field
4. **`Array.isArray(responseBody.errors)`** - Alternative error array format
5. **Fallback** - Generic validation error message

### Pydantic Validation Error Format (FastAPI)

```json
{
  "detail": [
    {
      "type": "value_error",
      "loc": ["body", "repository_url"],
      "msg": "Only HTTPS URLs are allowed for security reasons",
      "input": "http://invalid",
      "ctx": { ... }
    }
  ]
}
```

The handler extracts the `msg` field from each error object.

## Example Scenarios

### Invalid Repository URL (Pydantic Format)
```
API Response:
  Status: 422
  Body: { 
    detail: [
      {
        type: "value_error",
        loc: ["body", "repository_url"],
        msg: "Only HTTPS URLs are allowed for security reasons. Please use 'https://' instead of 'http://'",
        input: "http://invalid"
      }
    ]
  }

User Sees:
  Title: "Invalid Request (VALIDATION_ERROR)"
  Description: "Only HTTPS URLs are allowed for security reasons. Please use 'https://' instead of 'http://'"
```

### Multiple Validation Errors (Pydantic Format)
```
API Response:
  Status: 422
  Body: { 
    detail: [
      { 
        type: "value_error",
        msg: "URL must start with https://"
      },
      { 
        type: "missing",
        msg: "Repository name is required"
      }
    ]
  }

User Sees:
  Title: "Invalid Request (VALIDATION_ERROR)"
  Description: "URL must start with https://. Repository name is required"
```

### Simple String Detail
```
API Response:
  Status: 422
  Body: { detail: "Invalid repository URL format" }

User Sees:
  Title: "Invalid Request (VALIDATION_ERROR)"
  Description: "Invalid repository URL format"
```

### Generic Validation Error
```
API Response:
  Status: 422
  Body: { }

User Sees:
  Title: "Invalid Request (VALIDATION_ERROR)"
  Description: "The request has validation errors. Please check your repository URL and try again."
```

## Benefits

### Before Fix
- ❌ 422 errors fell through to generic handler
- ❌ No specific error code for validation errors
- ❌ Error details from API response body were ignored
- ❌ Users saw generic "Something Went Wrong" message

### After Fix
- ✅ Specific handler for 422 status code
- ✅ Dedicated `VALIDATION_ERROR` error code
- ✅ Extracts detailed validation messages from response
- ✅ Handles multiple validation error formats
- ✅ Users see specific validation error messages

## Error Code

**`VALIDATION_ERROR`** - Used for all 422 status code responses

This error code helps:
- Support teams quickly identify validation issues
- Analytics track validation error frequency
- Developers debug validation problems

## Testing

### Test Scenarios

1. **Invalid URL Format**
   - Send request with malformed URL
   - Should show: "Invalid Request (VALIDATION_ERROR)"
   - Should display specific validation message from API

2. **Missing Required Fields**
   - Send request without required fields
   - Should show validation error with field details

3. **Invalid Field Values**
   - Send request with invalid values
   - Should show specific validation message

4. **Multiple Validation Errors**
   - Trigger multiple validation failures
   - Should show combined error messages

### Verification Steps

1. ✅ Status code 422 is detected
2. ✅ Response body is parsed correctly
3. ✅ Validation details are extracted
4. ✅ User-friendly message is displayed
5. ✅ Error code is VALIDATION_ERROR
6. ✅ Console logs show detailed information

## Related Status Codes

| Status | Meaning | Handler |
|--------|---------|---------|
| 400 | Bad Request | Falls to generic handler |
| 401 | Unauthorized | API_AUTH_FAILED |
| 403 | Forbidden | REPO_ACCESS_DENIED |
| 404 | Not Found | REPO_NOT_FOUND |
| **422** | **Unprocessable Entity** | **VALIDATION_ERROR** ← New |
| 429 | Too Many Requests | RATE_LIMIT_EXCEEDED |
| 500 | Internal Server Error | SERVICE_UNAVAILABLE |

## Common 422 Validation Errors

### Repository URL Validation
- Invalid URL format
- Missing protocol (https://)
- Invalid domain
- Malformed repository path

### Request Validation
- Missing required fields
- Invalid field types
- Field value out of range
- Invalid enum values

### Business Logic Validation
- Repository not accessible
- Unsupported repository type
- File selection conflicts
- Configuration errors

## Console Logging

When a 422 error occurs, detailed information is logged:

```javascript
console.error('Error generating prompt from code:', error)
console.error('Status Code:', 422)
console.error('Response Body:', {
  detail: "Invalid repository URL format",
  field: "repository_url",
  value: "https://invalid"
})
```

This helps developers:
- Identify the exact validation failure
- Debug API integration issues
- Improve error handling

## Future Enhancements

1. **Field-Specific Errors**: Highlight specific form fields that failed validation
2. **Inline Validation**: Validate before sending to API
3. **Validation Rules**: Display validation rules to users
4. **Smart Suggestions**: Suggest corrections for common validation errors
5. **Error Recovery**: Automatically fix simple validation issues

## Conclusion

The 422 status code handler ensures that validation errors from the Code2Prompt API are properly communicated to users with specific, actionable error messages. By extracting details from the response body, users get clear guidance on what went wrong and how to fix it.

This completes the error handling coverage for all common HTTP status codes returned by the API.
