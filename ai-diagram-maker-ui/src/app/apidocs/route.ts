/**
 * Route: GET /apidocs
 *
 * Serves the Scalar interactive API documentation UI for the v2 API.
 * References the OpenAPI spec at /api/v2/openapi.json.
 */

import { ApiReference } from "@scalar/nextjs-api-reference";

export const GET = ApiReference({
  url: "/api/v2/openapi.json",
  pageTitle: "AI Diagram Maker — API Reference",
  theme: "default",
});
