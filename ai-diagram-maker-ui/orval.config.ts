import { defineConfig } from 'orval';

export default defineConfig({
  iconApi: {
    input: {
      target: '../ai-diagram-maker-icons/specs/openapi-v1.yaml',
    },
    output: {
      target: './src/lib/api/icon-api/icon-api.ts',
      client: 'react-query',
      mode: 'tags-split',
      schemas: './src/lib/api/icon-api/models',
      override: {
        mutator: {
          path: './src/lib/api/custom-fetch.ts',
          name: 'customFetch',
        },
      },
    },
  },
});
