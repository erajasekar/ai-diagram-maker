# API Diagram Generation Endpoint

## Overview

The `/api/v1/diagrams/generate` endpoint allows you to generate diagrams programmatically using API key authentication. This is a non-streaming endpoint that generates D2 code and compiles it to SVG in a single request.

## API Versioning

All external API endpoints are versioned under `/api/v1/`. This ensures:
- Stable, predictable endpoints for integrations
- Ability to introduce breaking changes in future versions (v2, v3, etc.)
- Clear separation from internal UI endpoints

## Endpoint

```
POST /api/v1/diagrams/generate
```

## Authentication

The endpoint supports two authentication methods:

1. **API Key (Recommended for programmatic access)**
   - Header: `Authorization: Bearer <your-api-key>`
   - Or: `Authorization: <your-api-key>`

2. **Session (Browser-based)**
   - Uses existing Supabase session cookies

## Request Body

```typescript
{
  userPrompt: string;          // Required - Description of the diagram to generate
  diagramType?: string;        // Optional - Type of diagram
  browserFingerprint?: string; // Optional - For future rate limiting
}
```

### Supported Diagram Types

- `flowchart` - Flowchart diagrams with decision points and process steps
- `architecture` - System architecture diagrams
- `sequence` - Sequence diagrams showing interactions over time
- `erd` - Entity Relationship Diagrams
- `network` - Network topology diagrams
- `workflow` - Workflow and process diagrams
- `uml` - UML class diagrams
- `mindmap` - Mind map diagrams

If no `diagramType` is specified, the AI will infer the appropriate type from the prompt.

## Response

### Success Response (200 OK)

```typescript
{
  success: true;
  svg: string;     // Generated SVG diagram
  d2Code: string;  // Generated D2 code
}
```

### Error Responses

#### 400 Bad Request
```typescript
{
  success: false;
  error: "Invalid request";
  details: "userPrompt is required and must be a non-empty string";
}
```

#### 401 Unauthorized
```typescript
{
  success: false;
  error: "Unauthorized";
  details: "Valid authentication required. Provide an API key in the Authorization header or a valid session.";
}
```

#### 402 Payment Required (Insufficient Credits)
```typescript
{
  success: false;
  error: "Insufficient credits";
  details: "You have no credits remaining. Please upgrade your plan to continue using the service.";
}
```

#### 422 Unprocessable Entity (D2 Compilation Failed)
```typescript
{
  success: false;
  error: "Failed to compile D2 code";
  details: string;  // Detailed compilation error
  d2Code?: string;  // The D2 code that failed to compile (for debugging)
}
```

#### 429 Too Many Requests (Rate Limited)
```typescript
{
  success: false;
  error: "Rate limit exceeded";
  details: string;
  rateLimitError: {
    message: string;
    retryAfter?: number;  // Seconds until retry is allowed
  };
}
```

#### 500 Internal Server Error
```typescript
{
  success: false;
  error: "Internal server error";
  details: string;
}
```

## Examples

### Example 1: Basic Architecture Diagram

```bash
curl -X POST https://your-domain.com/api/v1/diagrams/generate \
  -H "Authorization: Bearer sk_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "userPrompt": "Create a web application architecture with React frontend, Node.js backend, PostgreSQL database, and Redis cache",
    "diagramType": "architecture"
  }'
```

### Example 2: Flowchart Diagram

```bash
curl -X POST https://your-domain.com/api/v1/diagrams/generate \
  -H "Authorization: Bearer sk_your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "userPrompt": "Create a user login flow with email validation, password check, and 2FA verification",
    "diagramType": "flowchart"
  }'
```

### Example 3: Using JavaScript/TypeScript

```typescript
async function generateDiagram(apiKey: string, prompt: string, type?: string) {
  const response = await fetch('https://your-domain.com/api/v1/diagrams/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      userPrompt: prompt,
      diagramType: type,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.details || error.error);
  }

  const result = await response.json();
  return result;
}

// Usage
try {
  const diagram = await generateDiagram(
    'sk_your_api_key_here',
    'Create a microservices architecture with API gateway, auth service, and user service',
    'architecture'
  );
  
  console.log('SVG:', diagram.svg);
  console.log('D2 Code:', diagram.d2Code);
} catch (error) {
  console.error('Error:', error.message);
}
```

### Example 4: Using Python

```python
import requests
import json

def generate_diagram(api_key: str, prompt: str, diagram_type: str = None):
    url = "https://your-domain.com/api/v1/diagrams/generate"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "userPrompt": prompt
    }
    if diagram_type:
        payload["diagramType"] = diagram_type
    
    response = requests.post(url, headers=headers, json=payload)
    
    if response.status_code == 200:
        return response.json()
    else:
        error = response.json()
        raise Exception(f"Error {response.status_code}: {error.get('details', error.get('error'))}")

# Usage
try:
    result = generate_diagram(
        api_key="sk_your_api_key_here",
        prompt="Create a database ERD for an e-commerce system with users, products, orders, and payments",
        diagram_type="erd"
    )
    
    print("SVG Length:", len(result["svg"]))
    print("D2 Code:", result["d2Code"])
    
    # Save SVG to file
    with open("diagram.svg", "w") as f:
        f.write(result["svg"])
        
except Exception as e:
    print(f"Error: {e}")
```

## Integration with Existing Chat Flow

The new endpoint is designed to complement the existing streaming chat endpoint (`/api/chat`):

- **Use `/api/chat`** when:
  - Building interactive diagram creation experiences
  - Need streaming responses for real-time feedback
  - Working with existing diagrams (editing/modifying)
  - Want AI to ask clarifying questions

- **Use `/api/diagrams/generate`** when:
  - Building automated diagram generation workflows
  - Integration with external systems via API
  - Batch diagram generation
  - Simple request-response pattern is sufficient

## Rate Limiting (Future)

The endpoint accepts `browserFingerprint` in the request body for future rate limiting implementation. Currently, it's logged but not used for rate limiting. Future updates will implement:

- Per-user rate limits based on subscription tier
- Per-IP rate limits for API key usage
- Browser fingerprint-based rate limiting for additional security

## Notes

1. **Credit Consumption**: Each successful diagram generation consumes credits from your account balance.

2. **D2 Code**: The endpoint returns both SVG and D2 code. You can use the D2 code for further modifications or store it for version control.

3. **Compilation Errors**: If the AI generates invalid D2 code (rare), you'll receive a 422 error with the problematic D2 code for debugging.

4. **Prompt Quality**: Better prompts lead to better diagrams. Be specific about components, relationships, and structure.

5. **Diagram Type**: Specifying a diagram type helps guide the AI to generate the appropriate structure and styling.

## API Endpoint Information

You can GET the endpoint for API information:

```bash
curl https://your-domain.com/api/v1/diagrams/generate
```

This returns comprehensive API documentation in JSON format.

