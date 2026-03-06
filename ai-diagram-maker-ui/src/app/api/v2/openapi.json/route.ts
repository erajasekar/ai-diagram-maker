/**
 * API Route: GET /api/v2/openapi.json
 *
 * Serves the OpenAPI 3.1 specification for the v2 API.
 * Auto-generated from Zod schemas in src/lib/openapi/schemas/v2.ts.
 */

import { generateV2OpenAPISpec } from "@/lib/openapi/spec-v2";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const spec = generateV2OpenAPISpec();
  return NextResponse.json(spec);
}
