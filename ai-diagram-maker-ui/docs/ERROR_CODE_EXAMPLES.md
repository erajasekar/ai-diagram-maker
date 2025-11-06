# Error Code Display Examples

## How Error Codes Appear to Users

### Example 1: Repository Not Found
```
┌─────────────────────────────────────────────────────┐
│ ❌ Repository Not Found (REPO_NOT_FOUND)            │
│                                                     │
│ We couldn't find that repository. Please           │
│ double-check the URL and make sure the repository  │
│ exists on GitHub. You can copy the URL directly    │
│ from your browser's address bar.                   │
└─────────────────────────────────────────────────────┘
```

### Example 2: Rate Limit Exceeded
```
┌─────────────────────────────────────────────────────┐
│ ❌ Taking a Quick Break (RATE_LIMIT_EXCEEDED)       │
│                                                     │
│ You've made quite a few requests! Please wait      │
│ 2-3 minutes before trying again. This helps us     │
│ keep the service running smoothly for everyone.    │
└─────────────────────────────────────────────────────┘
```

### Example 3: Service Unavailable
```
┌─────────────────────────────────────────────────────┐
│ ❌ Service Temporarily Down (SERVICE_UNAVAILABLE)   │
│                                                     │
│ Our code analysis service is taking a short break. │
│ We're working on it! Please try again in 5-10      │
│ minutes. Your diagram will be worth the wait.      │
└─────────────────────────────────────────────────────┘
```

### Example 4: Private Repository
```
┌─────────────────────────────────────────────────────┐
│ ❌ Can't Access Repository (REPO_ACCESS_DENIED)     │
│                                                     │
│ It looks like this repository is private or        │
│ restricted. Please make sure the repository is     │
│ public, or if it's your private repo, we'll need   │
│ access credentials (coming soon!).                 │
└─────────────────────────────────────────────────────┘
```

### Example 5: Out of Credits
```
┌─────────────────────────────────────────────────────┐
│ ❌ Out of Credits (INSUFFICIENT_CREDITS)            │
│                                                     │
│ Looks like you've used all your credits! You can   │
│ purchase more credits from your account page to    │
│ continue creating amazing diagrams from your code. │
└─────────────────────────────────────────────────────┘
```

### Example 6: Request Timeout
```
┌─────────────────────────────────────────────────────┐
│ ❌ Taking Longer Than Expected (REQUEST_TIMEOUT)    │
│                                                     │
│ This repository is quite large and taking a while  │
│ to process. Try selecting fewer files in the file  │
│ tree, or use a smaller repository. You can also    │
│ add exclude patterns to skip large folders like    │
│ node_modules.                                      │
└─────────────────────────────────────────────────────┘
```

### Example 7: Network Error
```
┌─────────────────────────────────────────────────────┐
│ ❌ Connection Problem (NETWORK_ERROR)               │
│                                                     │
│ We're having trouble connecting to our servers.    │
│ Please check your internet connection and try      │
│ again. If your connection is fine, the issue might │
│ be on our end—give it another try in a minute.     │
└─────────────────────────────────────────────────────┘
```

### Example 8: Invalid URL
```
┌─────────────────────────────────────────────────────┐
│ ❌ URL Doesn't Look Right (INVALID_URL)             │
│                                                     │
│ The repository URL format isn't quite right.       │
│ Please use a full GitHub URL like:                 │
│ https://github.com/username/repository.            │
│ You can copy it directly from GitHub.              │
└─────────────────────────────────────────────────────┘
```

## Support Conversation Example

**User Email:**
```
Subject: Can't generate diagram from my repository

Hi, I'm trying to generate a diagram from my GitHub repository 
but I keep getting an error. The error code is REPO_NOT_FOUND.

Can you help?
```

**Support Response:**
```
Hi there!

Thanks for including the error code (REPO_NOT_FOUND) - that helps 
us identify the issue quickly!

This error means the system couldn't locate your repository. Here 
are a few things to check:

1. Make sure the repository URL is correct and complete
   Example: https://github.com/username/repository
   
2. Verify the repository exists and is public
   
3. Try copying the URL directly from your browser's address bar
   while viewing the repository on GitHub

If you're still having trouble, please reply with the repository 
URL you're trying to use and we'll investigate further.

Best regards,
Support Team
```

## Developer Console Output

When errors occur, developers see:
```javascript
console.error('Failed to generate diagram prompt:', 
  'Repository Not Found', 
  'We couldn\'t find that repository...'
);

// Error object includes:
{
  success: false,
  error: 'Repository Not Found',
  errorCode: 'REPO_NOT_FOUND',
  details: 'We couldn\'t find that repository. Please double-check...'
}
```

## Error Code Benefits

### For Users
- **Quick Reference**: "I got error REPO_NOT_FOUND"
- **Self-Service**: Can search error code in documentation
- **Clear Communication**: Precise when reporting issues

### For Support
- **Instant Recognition**: Knows exactly what went wrong
- **Faster Resolution**: No need to ask clarifying questions
- **Better Tracking**: Can identify patterns in support tickets

### For Developers
- **Easy Debugging**: Error codes in logs are searchable
- **Monitoring**: Can set up alerts for specific error codes
- **Analytics**: Track which errors are most common

## Error Code in Different Contexts

### Toast Notification (User-Facing)
```
Title: "Repository Not Found (REPO_NOT_FOUND)"
Description: "We couldn't find that repository..."
```

### Console Log (Developer)
```
Error: REPO_NOT_FOUND - Repository Not Found
Details: We couldn't find that repository. Please double-check...
```

### Support Ticket (Support Team)
```
Error Code: REPO_NOT_FOUND
User Message: "Can't access my repository"
Timestamp: 2025-10-30 22:10:45
```

### Analytics Dashboard (Product Team)
```
Top Errors (Last 7 Days):
1. REPO_NOT_FOUND - 45 occurrences
2. RATE_LIMIT_EXCEEDED - 23 occurrences
3. SERVICE_UNAVAILABLE - 12 occurrences
4. NETWORK_ERROR - 8 occurrences
5. INVALID_URL - 6 occurrences
```

## Best Practices

### When Showing Error Codes to Users
✅ **DO**: Include error code in parentheses after title
✅ **DO**: Keep user-friendly message as primary content
✅ **DO**: Make error code easy to copy/reference
✅ **DO**: Maintain consistent format across all errors

❌ **DON'T**: Show only the error code without explanation
❌ **DON'T**: Use technical jargon in the description
❌ **DON'T**: Hide error codes in hard-to-find places
❌ **DON'T**: Change error code format inconsistently

### When Logging Errors
✅ **DO**: Log error code, title, and details
✅ **DO**: Include timestamp and user context
✅ **DO**: Add relevant metadata (URL, file count, etc.)
✅ **DO**: Use structured logging for easy parsing

### When Documenting Errors
✅ **DO**: Create comprehensive error code reference
✅ **DO**: Include examples and solutions for each code
✅ **DO**: Keep documentation up to date
✅ **DO**: Make error codes searchable

## Conclusion

Error codes transform vague error messages into precise, actionable information. The format `"User-Friendly Title (ERROR_CODE)"` provides the best of both worlds:

- **Users** get clear, empathetic guidance
- **Support** gets precise error identification
- **Developers** get debuggable, trackable errors

This implementation makes errors less frustrating and more informative for everyone involved.
