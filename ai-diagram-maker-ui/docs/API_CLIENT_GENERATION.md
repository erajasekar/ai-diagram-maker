# API Client Generation

## Overview

This project uses OpenAPI Generator to automatically generate a TypeScript client for the Code2Prompt API.

## Prerequisites

- Ensure the Code2Prompt API server is running at `http://localhost:8000`
- The OpenAPI spec should be available at `http://localhost:8000/openapi.json`

## Generating the Client

Run the following command to generate the TypeScript API client:

```bash
npm run generate:api-client
```

This will:
1. Fetch the OpenAPI specification from `http://localhost:8000/openapi.json`
2. Generate TypeScript client code using the `typescript-fetch` generator
3. Output the generated code to `src/code2prompt-api-client/`

## Using the Generated Client

After generation, you can import and use the client in your TypeScript code:

```typescript
import { Configuration, DefaultApi } from '@/code2prompt-api-client';

// Create a configuration
const config = new Configuration({
  basePath: 'http://localhost:8000',
});

// Create an API instance
const api = new DefaultApi(config);

// Use the API
const response = await api.someEndpoint();
```

## Notes

- The generated client code is gitignored and should be regenerated as needed
- Regenerate the client whenever the API specification changes
- The generator uses the `typescript-fetch` template which works well with modern browsers and Node.js

## Troubleshooting

If generation fails:
1. Verify the API server is running: `curl http://localhost:8000/openapi.json`
2. Check that the OpenAPI spec is valid JSON
3. Ensure you have the latest version of `@openapitools/openapi-generator-cli` installed
