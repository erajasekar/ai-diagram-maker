# Empathetic Error Messages - Implementation Guide

## Overview
Enhanced all error messages with empathy and clear next steps to create a more supportive user experience.

## Design Principles

### 1. **Empathy First**
- Acknowledge the user's frustration
- Use conversational, friendly language
- Avoid technical jargon and blame

### 2. **Clear Next Steps**
- Tell users exactly what they can do
- Provide specific examples when helpful
- Offer alternatives when possible

### 3. **Positive Tone**
- Frame issues as temporary or solvable
- Use encouraging language
- Maintain optimism even in error states

## Error Message Transformations

### Authentication Issues (401)
**Before:**
```
Error: "Authentication Error"
Details: "Unable to authenticate with the code analysis service. Please contact support if this persists."
```

**After:**
```
Error: "Authentication Issue"
Details: "We're having trouble connecting to the code analysis service. This is likely a temporary issue on our end. Please try again in a few moments, or contact support if the problem continues."
```

**Improvements:**
- ✅ Takes ownership ("on our end")
- ✅ Reassures it's temporary
- ✅ Specific timeframe ("few moments")

---

### Access Denied (403)
**Before:**
```
Error: "Access Denied"
Details: "You don't have permission to access this repository. Please check if the repository is public or provide valid credentials."
```

**After:**
```
Error: "Can't Access Repository"
Details: "It looks like this repository is private or restricted. Please make sure the repository is public, or if it's your private repo, we'll need access credentials (coming soon!)."
```

**Improvements:**
- ✅ Softer language ("Can't" vs "Denied")
- ✅ Explains why ("private or restricted")
- ✅ Hints at future feature ("coming soon!")

---

### Repository Not Found (404)
**Before:**
```
Error: "Repository Not Found"
Details: "The GitHub repository could not be found. Please verify the URL is correct and the repository exists."
```

**After:**
```
Error: "Repository Not Found"
Details: "We couldn't find that repository. Please double-check the URL and make sure the repository exists on GitHub. You can copy the URL directly from your browser's address bar."
```

**Improvements:**
- ✅ First person ("We couldn't")
- ✅ Specific action ("copy the URL directly")
- ✅ Helpful tip (browser's address bar)

---

### Rate Limiting (429)
**Before:**
```
Error: "Rate Limit Exceeded"
Details: "Too many requests. Please wait a few minutes before trying again."
```

**After:**
```
Error: "Taking a Quick Break"
Details: "You've made quite a few requests! Please wait 2-3 minutes before trying again. This helps us keep the service running smoothly for everyone."
```

**Improvements:**
- ✅ Playful, non-threatening title
- ✅ Specific timeframe ("2-3 minutes")
- ✅ Explains the why (service stability)
- ✅ Community-minded ("for everyone")

---

### Service Unavailable (500, 502, 503)
**Before:**
```
Error: "Service Temporarily Unavailable"
Details: "The code analysis service is currently experiencing issues. Please try again in a few minutes."
```

**After:**
```
Error: "Service Temporarily Down"
Details: "Our code analysis service is taking a short break. We're working on it! Please try again in 5-10 minutes. Your diagram will be worth the wait."
```

**Improvements:**
- ✅ Humanizes the service ("taking a break")
- ✅ Shows active work ("We're working on it!")
- ✅ Specific timeframe ("5-10 minutes")
- ✅ Positive ending ("worth the wait")

---

### Timeout Errors
**Before:**
```
Error: "Request Timeout"
Details: "The repository is taking too long to process. Try selecting fewer files or a smaller repository."
```

**After:**
```
Error: "Taking Longer Than Expected"
Details: "This repository is quite large and taking a while to process. Try selecting fewer files in the file tree, or use a smaller repository. You can also add exclude patterns to skip large folders like node_modules."
```

**Improvements:**
- ✅ Explains the cause ("quite large")
- ✅ Multiple solutions offered
- ✅ Specific example ("node_modules")
- ✅ References UI feature ("file tree")

---

### Network Errors
**Before:**
```
Error: "Network Error"
Details: "Unable to connect to the code analysis service. Please check your internet connection and try again."
```

**After:**
```
Error: "Connection Problem"
Details: "We're having trouble connecting to our servers. Please check your internet connection and try again. If your connection is fine, the issue might be on our end—give it another try in a minute."
```

**Improvements:**
- ✅ Acknowledges multiple causes
- ✅ Doesn't assume user's fault
- ✅ Specific retry timeframe ("in a minute")
- ✅ Casual, friendly tone ("give it another try")

---

### Invalid URL
**Before:**
```
Error: "Invalid Repository URL"
Details: "The repository URL format is incorrect. Please enter a valid GitHub repository URL."
```

**After:**
```
Error: "URL Doesn't Look Right"
Details: "The repository URL format isn't quite right. Please use a full GitHub URL like: https://github.com/username/repository. You can copy it directly from GitHub."
```

**Improvements:**
- ✅ Conversational language ("Doesn't Look Right")
- ✅ Concrete example provided
- ✅ Helpful tip (copy from GitHub)
- ✅ Softer tone ("isn't quite right")

---

### Insufficient Credits
**Before:**
```
Error: "Insufficient Credits"
Details: "You don't have enough credits to generate a diagram from code. Please purchase more credits."
```

**After:**
```
Error: "Out of Credits"
Details: "Looks like you've used all your credits! You can purchase more credits from your account page to continue creating amazing diagrams from your code."
```

**Improvements:**
- ✅ Celebratory tone (you've been using it!)
- ✅ Specific location ("account page")
- ✅ Positive framing ("amazing diagrams")
- ✅ Encouraging continuation

---

### Generic Errors
**Before:**
```
Error: "Code Analysis Failed"
Details: "An error occurred while analyzing your code. Please try again."
```

**After:**
```
Error: "Something Went Wrong"
Details: "We encountered an unexpected issue while analyzing your code. Please try again, and if the problem persists, let us know so we can help!"
```

**Improvements:**
- ✅ Takes ownership ("We encountered")
- ✅ Offers support ("let us know")
- ✅ Emphasizes helpfulness ("we can help!")

---

### Unexpected Errors
**Before:**
```
Error: "Unexpected Error"
Details: "An unexpected error occurred. Please try again or contact support if the issue persists."
```

**After:**
```
Error: "Oops, Something Unexpected Happened"
Details: "We ran into an unexpected issue. Please try again, and if it keeps happening, reach out to us—we're here to help!"
```

**Improvements:**
- ✅ Humanizing interjection ("Oops")
- ✅ First person ("We ran into")
- ✅ Welcoming support ("we're here to help!")
- ✅ Casual, approachable tone

## Key Improvements Summary

### Language Patterns Used

1. **"We" statements** - Takes ownership and creates partnership
   - "We couldn't find..."
   - "We're having trouble..."
   - "We ran into..."

2. **Specific timeframes** - Reduces uncertainty
   - "2-3 minutes"
   - "5-10 minutes"
   - "in a few moments"

3. **Concrete examples** - Makes actions clear
   - "https://github.com/username/repository"
   - "node_modules"
   - "browser's address bar"

4. **Multiple solutions** - Empowers users
   - "Try selecting fewer files OR use a smaller repository"
   - "Check your connection AND give it another try"

5. **Positive framing** - Maintains optimism
   - "worth the wait"
   - "amazing diagrams"
   - "we're here to help!"

6. **Explanations** - Helps users understand
   - "This repository is quite large..."
   - "This helps us keep the service running smoothly..."
   - "It looks like this repository is private..."

## Testing the Experience

### User Scenarios to Test

1. **New User with Typo in URL**
   - Should feel guided, not scolded
   - Should know exactly how to fix it

2. **Power User Hitting Rate Limits**
   - Should understand it's for good reason
   - Should know exact wait time

3. **User with Large Repository**
   - Should understand the cause
   - Should have multiple solutions
   - Should feel empowered to optimize

4. **User During Service Outage**
   - Should feel reassured
   - Should know we're working on it
   - Should have realistic expectations

## Benefits

### For Users
- **Less Frustration**: Empathetic tone reduces negative emotions
- **More Clarity**: Specific next steps reduce confusion
- **Better Success**: Multiple solutions increase resolution rate
- **Stronger Trust**: Transparent communication builds confidence

### For Product
- **Reduced Support Tickets**: Clear guidance enables self-service
- **Better Retention**: Positive error experience keeps users engaged
- **Improved Perception**: Professional, caring brand image
- **Higher Conversion**: Users more likely to retry after errors

### For Development
- **Consistent Voice**: All errors follow same empathetic pattern
- **Easy Maintenance**: Clear structure for adding new errors
- **Better Debugging**: Detailed messages help identify issues

## Voice Guidelines

### Do's ✅
- Use "we" and "our" (partnership)
- Provide specific timeframes
- Offer multiple solutions
- Explain the "why"
- End on a positive note
- Use conversational language
- Give concrete examples

### Don'ts ❌
- Blame the user
- Use technical jargon
- Be vague about next steps
- Sound robotic or cold
- Leave users without options
- Use passive voice
- Make empty promises

## Future Enhancements

1. **Contextual Help Links**: Add relevant documentation links
2. **Smart Suggestions**: Offer AI-powered solutions based on error
3. **Progress Indicators**: Show what's happening during long operations
4. **Success Stories**: Show examples of successful diagrams after errors
5. **Community Support**: Link to community forum for complex issues

## Conclusion

These empathetic error messages transform frustrating moments into supportive experiences. By combining clear guidance with a friendly tone, we help users succeed while building trust and loyalty.
