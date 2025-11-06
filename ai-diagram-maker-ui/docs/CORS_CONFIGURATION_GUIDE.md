# CORS Configuration Guide

## Overview

The API endpoint `/api/v1/diagrams/generate` has been configured to accept cross-origin requests from specific allowed origins. This enables the API to be called from your marketing website and local development environments.

## Allowed Origins

The following origins are configured to access the API:

1. **Production Marketing Site**: `https://aidiagrammaker.com`
2. **Local Development**: `http://localhost:4321`
3. **App Local Development**: `http://localhost:3000`

## Implementation Details

### CORS Headers

The API returns the following CORS headers:

- `Access-Control-Allow-Origin`: The requesting origin (if allowed)
- `Access-Control-Allow-Methods`: `GET, POST, OPTIONS`
- `Access-Control-Allow-Headers`: `Content-Type, Authorization`
- `Access-Control-Max-Age`: `86400` (24 hours)

### Supported HTTP Methods

- **OPTIONS**: Preflight requests (automatically handled)
- **POST**: Generate diagrams
- **GET**: API documentation

### Security

- Only whitelisted origins can make requests
- All requests require valid authentication (API key or session)
- CORS headers are included in all responses (success and error)

## Testing

### 1. From localhost:4321

```javascript
// Example: Calling from your local marketing site
const response = await fetch('https://app.aidiagrammaker.com/api/v1/diagrams/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_API_KEY'
  },
  body: JSON.stringify({
    userPrompt: 'Create a simple web application architecture',
    diagramType: 'architecture'
  })
});

const data = await response.json();
console.log(data);
```

### 2. From Production Marketing Site

```javascript
// Example: Calling from https://aidiagrammaker.com
const response = await fetch('https://app.aidiagrammaker.com/api/v1/diagrams/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_API_KEY'
  },
  body: JSON.stringify({
    userPrompt: 'Create a database schema diagram',
    diagramType: 'erd'
  })
});

const data = await response.json();
```

### 3. Using the Example HTML File

An example HTML file is provided at `examples/cors-api-usage-example.html`. To test:

1. Serve it from `http://localhost:4321` (or any allowed origin)
2. Open in browser
3. Enter your API key
4. Enter a diagram prompt
5. Click "Generate Diagram"

## Adding New Origins

To add new allowed origins, update the `ALLOWED_ORIGINS` array in:

```typescript
// src/app/api/v1/diagrams/generate/route.ts

const ALLOWED_ORIGINS = [
  'https://aidiagrammaker.com',
  'http://localhost:4321',
  'http://localhost:3000',
  // Add new origins here
];
```

## Response Format

### Success Response (200)

```json
{
  "success": true,
  "svg": "<svg>...</svg>",
  "d2Code": "shape1 -> shape2",
  "text": "Generated diagram description"
}
```

### Error Responses

- **401 Unauthorized**: Missing or invalid API key
- **400 Bad Request**: Invalid input parameters
- **402 Payment Required**: Insufficient credits
- **422 Unprocessable Entity**: Invalid D2 code generated
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Unexpected error

## Browser Console Testing

Quick test from browser console (when on an allowed origin):

```javascript
fetch('https://app.aidiagrammaker.com/api/v1/diagrams/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_API_KEY_HERE'
  },
  body: JSON.stringify({
    userPrompt: 'Create a simple flowchart',
    diagramType: 'flowchart'
  })
})
.then(r => r.json())
.then(d => console.log(d));
```

## Troubleshooting

### CORS Error in Browser

If you see a CORS error:

1. **Check the origin**: Ensure you're calling from an allowed origin
2. **Check the URL**: Verify the API URL is correct
3. **Check headers**: Ensure `Content-Type` and `Authorization` headers are set
4. **Check browser console**: Look for specific CORS error messages

### Common Issues

1. **"No 'Access-Control-Allow-Origin' header"**
   - Origin is not in the allowed list
   - Check that you're using the exact URL (https vs http, www vs non-www)

2. **"Preflight request failed"**
   - OPTIONS request is being blocked
   - Check that the API endpoint is accessible

3. **401 Unauthorized**
   - API key is missing or invalid
   - Ensure the `Authorization` header is set: `Bearer YOUR_API_KEY`

## Next Steps

1. Deploy the updated code to Vercel
2. Test from `http://localhost:4321`
3. Test from production at `https://aidiagrammaker.com`
4. Monitor CORS-related errors in logs

## Additional Resources

- [MDN CORS Documentation](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- API Documentation: `GET https://app.aidiagrammaker.com/api/v1/diagrams/generate`

