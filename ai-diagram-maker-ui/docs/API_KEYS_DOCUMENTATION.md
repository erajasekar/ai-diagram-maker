# API Key Authentication Documentation

## Overview

The AI Diagram Maker now supports API key authentication, allowing external applications to create diagrams programmatically without requiring user login sessions. This is backward compatible with existing session-based authentication.

## Managing API keys in the app

You can create and manage API keys from the **Settings** page in the app:

1. Open the dashboard and click **Settings** in the left sidebar.
2. In the **API Keys** section, click **Create API key**, give it a name (e.g. "MCP Server", "CLI"), and create it.
3. Copy the key when it is shown (it is only displayed once) and store it securely.
4. To revoke access, delete the key from the same Settings page.

Keys created here work with the MCP server, CLI, and any integration that uses the `Authorization: Bearer <key>` header.

## Architecture

### Database Schema

A new `ApiKey` table has been added with the following structure:

```prisma
model ApiKey {
  id          String    @id @default(cuid())
  userId      String
  name        String    // User-friendly name for the key
  keyHash     String    @unique // SHA-256 hash of the API key
  lastUsedAt  DateTime?
  expiresAt   DateTime? // Optional expiration
  isActive    Boolean   @default(true)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  user        Users     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([keyHash]) // Fast lookup by key hash
  @@index([userId, isActive]) // For listing user's active keys
  @@index([userId, createdAt]) // For chronological listing
}
```

### Authentication Flow

The unified authentication system checks for API keys first, then falls back to session-based auth:

1. **API Key Auth** (priority):
   - Checks for `Authorization` header
   - Supports both `Bearer <key>` and `<key>` formats
   - Validates key against hashed value in database
   - Checks if key is active and not expired
   - Updates `lastUsedAt` timestamp

2. **Session Auth** (fallback):
   - Uses existing Supabase session authentication
   - Maintains backward compatibility

## API Endpoints

### Create API Key

**POST** `/api/api-keys`

Creates a new API key for the authenticated user.

**Request Body:**
```json
{
  "name": "My Production App",
  "expiresAt": "2025-12-31T23:59:59Z"  // Optional
}
```

**Response:**
```json
{
  "apiKey": "ak_live_xxxxxxxxxxxxxxxx",  // ONLY shown once!
  "id": "clxxxxxxxxxxxx",
  "name": "My Production App",
  "expiresAt": "2025-12-31T23:59:59.000Z",
  "createdAt": "2025-10-01T12:00:00.000Z",
  "message": "API key created successfully. Save this key securely - it will not be shown again."
}
```

### List API Keys

**GET** `/api/api-keys`

Lists all API keys for the authenticated user.

**Response:**
```json
{
  "apiKeys": [
    {
      "id": "clxxxxxxxxxxxx",
      "name": "My Production App",
      "lastUsedAt": "2025-10-01T14:30:00.000Z",
      "expiresAt": null,
      "isActive": true,
      "createdAt": "2025-10-01T12:00:00.000Z",
      "updatedAt": "2025-10-01T12:00:00.000Z"
    }
  ]
}
```

### Get Specific API Key

**GET** `/api/api-keys/[id]`

Gets details for a specific API key.

**Response:**
```json
{
  "apiKey": {
    "id": "clxxxxxxxxxxxx",
    "name": "My Production App",
    "lastUsedAt": "2025-10-01T14:30:00.000Z",
    "expiresAt": null,
    "isActive": true,
    "createdAt": "2025-10-01T12:00:00.000Z",
    "updatedAt": "2025-10-01T12:00:00.000Z"
  }
}
```

### Revoke API Key

**PATCH** `/api/api-keys/[id]`

Deactivates an API key (sets `isActive` to false).

**Response:**
```json
{
  "message": "API key revoked successfully",
  "id": "clxxxxxxxxxxxx"
}
```

### Delete API Key

**DELETE** `/api/api-keys/[id]`

Permanently deletes an API key.

**Response:**
```json
{
  "message": "API key deleted successfully",
  "id": "clxxxxxxxxxxxx"
}
```

## Using API Keys

### Creating Diagrams with API Key

Use the existing chat endpoint with your API key in the `Authorization` header:

**POST** `/api/chat`

**Headers:**
```
Authorization: Bearer ak_live_xxxxxxxxxxxxxxxx
Content-Type: application/json
```

**Request Body:**
```json
{
  "messages": [
    {
      "role": "user",
      "content": "Create a flowchart showing a user login process"
    }
  ],
  "workspaceId": "clxxxxxxxxxxxx"
}
```

The API will:
1. Authenticate using the API key
2. Identify the user associated with the key
3. Create diagram in the specified workspace
4. Track usage in `DiagramConversation` table
5. Deduct credits from the user's `UserCreditBalance`

### Credit Tracking

- Credit usage is tracked at the **user level**, not per API key
- All diagrams created via API keys are logged in the `DiagramConversation` table with the authenticated user's ID
- Credits are deducted from the user's balance just like session-based requests

## Security Considerations

### API Key Format

- Format: `ak_live_` + 32 random bytes (base64url encoded)
- Stored as SHA-256 hash in database
- Plain text key only shown once during creation

### Best Practices

1. **Never commit API keys to version control**
2. **Store keys securely** (environment variables, secret managers)
3. **Rotate keys regularly**
4. **Use different keys for different applications**
5. **Set expiration dates** for additional security
6. **Revoke unused keys** immediately
7. **Monitor `lastUsedAt`** to detect unusual activity

### Rate Limiting

Consider implementing rate limiting per API key or user to prevent abuse.

## Migration

### Running the Migration

```bash
npx prisma migrate dev --name add_api_key_table
```

This will:
1. Create the `ApiKey` table
2. Add the relationship to the `Users` table
3. Create necessary indexes

### Backward Compatibility

✅ **Fully backward compatible** - all existing functionality works unchanged:

- Session-based authentication continues to work
- Existing API routes automatically support both auth methods
- No changes required to client code
- Credit tracking works identically for both auth methods

## Implementation Details

### Core Files

1. **Schema**: `/prisma/schema.prisma`
   - ApiKey model definition

2. **API Key Functions**: `/src/prisma/apiKeyFunctions.ts`
   - `createApiKey()` - Generate and store API key
   - `validateApiKey()` - Validate and get user ID
   - `revokeApiKey()` - Deactivate key
   - `deleteApiKey()` - Remove key
   - `listApiKeys()` - Get user's keys

3. **Unified Auth**: `/src/lib/server/unified-auth.ts`
   - `getUserIdFromRequest()` - Check API key then session
   - `requireAuth()` - Enforce authentication
   - `getUserId()` - Get user ID (backward compatible)
   - `getUser()` - Get user with email

4. **API Routes**: 
   - `/src/app/api/api-keys/route.ts` - Create/list keys
   - `/src/app/api/api-keys/[id]/route.ts` - Get/revoke/delete key

### Updated Files for Unified Auth

The following files now use unified authentication (support both session and API keys):

- `/src/lib/server/chat-service.ts`
- `/src/app/actions/diagram-actions.ts`
- `/src/app/actions/dashboard-actions.ts`
- `/src/app/api/credits/details/route.ts`
- `/src/app/api/credits/check/route.ts`

## Example Usage

### Node.js/TypeScript

```typescript
import fetch from 'node-fetch';

const API_KEY = process.env.AI_DIAGRAM_API_KEY;
const API_URL = 'https://your-app.com/api';

async function createDiagram(prompt: string, workspaceId: string) {
  const response = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      workspaceId
    })
  });

  return response.body; // Stream response
}

// Usage
await createDiagram(
  'Create a database schema diagram for an e-commerce system',
  'clxxxxxxxxxxxx'
);
```

### Python

```python
import os
import requests

API_KEY = os.environ.get('AI_DIAGRAM_API_KEY')
API_URL = 'https://your-app.com/api'

def create_diagram(prompt: str, workspace_id: str):
    response = requests.post(
        f'{API_URL}/chat',
        headers={
            'Authorization': f'Bearer {API_KEY}',
            'Content-Type': 'application/json',
        },
        json={
            'messages': [
                {
                    'role': 'user',
                    'content': prompt
                }
            ],
            'workspaceId': workspace_id
        },
        stream=True
    )
    
    return response

# Usage
create_diagram(
    'Create a system architecture diagram for a microservices app',
    'clxxxxxxxxxxxx'
)
```

### cURL

```bash
curl -X POST https://your-app.com/api/chat \
  -H "Authorization: Bearer ak_live_xxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Create a UML class diagram for a blog system"
      }
    ],
    "workspaceId": "clxxxxxxxxxxxx"
  }'
```

## Future Enhancements

Potential improvements to consider:

1. **Per-key analytics** - Track usage per API key
2. **Scoped permissions** - Limit keys to specific workspaces or actions
3. **Webhook events** - Notify on diagram completion
4. **Rate limiting** - Per-key or per-user limits
5. **IP whitelisting** - Additional security layer
6. **Usage quotas** - Separate limits per API key

