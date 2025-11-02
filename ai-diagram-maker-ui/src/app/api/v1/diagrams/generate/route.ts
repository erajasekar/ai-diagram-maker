/**
 * API Route: /api/v1/diagrams/generate
 * 
 * Non-streaming diagram generation endpoint for API key authentication.
 * Generates D2 code and SVG from user prompt without streaming.
 * 
 * Version: v1
 */

import { getUserIdFromRequest } from "@/lib/server/unified-auth";
import { generateDiagramFromPrompt } from "@/lib/server/diagram-generation-service";
import { getRateLimiter } from "@/lib/server/rate-limiter";
import { updateUserCreditBalance } from "@/prisma/subscriptionFunctions";
import { calculateLLMCost, calculateAICredits, calculateAICreditsLegacy } from "@/lib/model-pricing";
import { NextResponse } from "next/server";

// Set maximum duration for this route to 60 seconds
export const maxDuration = 60;

export interface GenerateDiagramRequest {
  userPrompt: string;
  diagramType?: string;
  browserFingerprint?: string;
  useMock?: boolean;
}

/**
 * Allowed origins for CORS
 */
const ALLOWED_ORIGINS = [
  'https://aidiagrammaker.com',
  'https://www.aidiagrammaker.com',
  'http://localhost:4321',
  'http://localhost:3000', // For local development of the app itself
];

/**
 * Add CORS headers to response
 */
function getCorsHeaders(origin: string | null) {
  // Check if the origin is allowed
  const isAllowedOrigin = origin && ALLOWED_ORIGINS.includes(origin);
  
  return {
    'Access-Control-Allow-Origin': isAllowedOrigin ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400', // 24 hours
  };
}

/**
 * Handle preflight OPTIONS request
 */
export async function OPTIONS(req: Request) {
  const origin = req.headers.get('origin');
  return NextResponse.json({}, { 
    status: 200,
    headers: getCorsHeaders(origin)
  });
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  try {
    // Authenticate using unified auth (supports both session and API key)
    const auth = await getUserIdFromRequest();
    
    if (!auth) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Unauthorized",
          details: "Valid authentication required. Provide an API key in the Authorization header or a valid session."
        },
        { 
          status: 401,
          headers: corsHeaders
        }
      );
    }

    console.log("=== Diagram Generation API Request ===");
    console.log("Auth source:", auth.source);
    console.log("User ID:", auth.userId);

    // Parse request body
    const body: GenerateDiagramRequest = await req.json();
    
    // Validate request
    if (!body.userPrompt || typeof body.userPrompt !== 'string' || body.userPrompt.trim().length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Invalid request",
          details: "userPrompt is required and must be a non-empty string"
        },
        { 
          status: 400,
          headers: corsHeaders
        }
      );
    }

    // Optional validation for diagramType
    if (body.diagramType && typeof body.diagramType !== 'string') {
      return NextResponse.json(
        { 
          success: false, 
          error: "Invalid request",
          details: "diagramType must be a string"
        },
        { 
          status: 400,
          headers: corsHeaders
        }
      );
    }

    // Optional validation for useMock
    if (body.useMock !== undefined && typeof body.useMock !== 'boolean') {
      return NextResponse.json(
        { 
          success: false, 
          error: "Invalid request",
          details: "useMock must be a boolean"
        },
        { 
          status: 400,
          headers: corsHeaders
        }
      );
    }

    console.log("User prompt length:", body.userPrompt.length);
    console.log("Diagram type:", body.diagramType || "unspecified");
    console.log("Browser fingerprint:", body.browserFingerprint ? "present" : "not provided");
    console.log("Use mock:", body.useMock || false);

    // Rate limiting based on browserFingerprint
    if (body.browserFingerprint) {
      const rateLimiter = getRateLimiter();
      const rateLimitResult = await rateLimiter.checkRateLimit(body.browserFingerprint);

      if (!rateLimitResult.allowed) {
        console.warn("Rate limit exceeded for fingerprint:", body.browserFingerprint.substring(0, 8) + "...");
        
        return NextResponse.json(
          {
            success: false,
            error: "Rate limit exceeded",
            details: `Maximum ${rateLimitResult.total} requests per day exceeded. Please try again after ${rateLimitResult.resetAt.toISOString()}`,
            rateLimitError: {
              limit: rateLimitResult.total,
              remaining: rateLimitResult.remaining,
              resetAt: rateLimitResult.resetAt.toISOString(),
              retryAfter: Math.ceil((rateLimitResult.resetAt.getTime() - Date.now()) / 1000)
            }
          },
          {
            status: 429,
            headers: {
              ...corsHeaders,
              'X-RateLimit-Limit': rateLimitResult.total.toString(),
              'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
              'X-RateLimit-Reset': rateLimitResult.resetAt.toISOString(),
              'Retry-After': Math.ceil((rateLimitResult.resetAt.getTime() - Date.now()) / 1000).toString(),
            }
          }
        );
      }

      console.log(
        "Rate limit check passed:",
        rateLimitResult.remaining,
        "requests remaining"
      );
    }

    // Generate diagram
    const result = await generateDiagramFromPrompt({
      userPrompt: body.userPrompt,
      diagramType: body.diagramType,
      userId: auth.userId,
      browserFingerprint: body.browserFingerprint,
      useMock: body.useMock
    });

    // Handle the response
    if (!result.success) {
      // Determine appropriate status code
      let statusCode = 500;
      
      if (result.error === "Insufficient credits") {
        statusCode = 402; // Payment Required
      } else if (result.rateLimitError) {
        statusCode = 429; // Too Many Requests
      } else if (result.error === "Failed to compile D2 code") {
        statusCode = 422; // Unprocessable Entity (LLM generated invalid D2)
        
        // Log actual D2 compilation error details
        console.error("=== D2 Compilation Error ===");
        console.error("Error:", result.error);
        console.error("Details:", result.details);
        if (result.d2Code) {
          console.error("D2 Code that failed to compile:");
          console.error(result.d2Code);
        }
      }

      return NextResponse.json(result, { 
        status: statusCode,
        headers: corsHeaders
      });
    }

    // Success response
    console.log("=== Diagram Generation Successful ===");
    console.log("SVG generated, length:", result.svg?.length || 0);
    console.log("D2 code length:", result.d2Code?.length || 0);

    // Log token usage and update credit balance
    if (result.usage && result.usage.totalTokens > 0) {
      // Calculate credits using NEW cost-based method
      const creditCalculation = calculateAICredits(
        result.modelUsed || 'unknown',
        result.usage.promptTokens,
        result.usage.completionTokens,
        result.usage.cachedInputTokens || 0,
        result.usage.cacheWriteInputTokens || 0
      );
      
      // Calculate credits using OLD token-based method for comparison
      const legacyCredits = calculateAICreditsLegacy(result.usage.totalTokens);
      
      console.log("RAJA === API Credit Calculation (NEW vs OLD) ===");
      console.log("RAJA Model:", result.modelUsed);
      console.log("RAJA ");
      console.log("RAJA Token Usage:");
      console.log("RAJA   - Input tokens (no cache):", result.usage.promptTokens);
      console.log("RAJA   - Cache write tokens:", result.usage.cacheWriteInputTokens || 0);
      console.log("RAJA   - Cache read tokens:", result.usage.cachedInputTokens || 0);
      console.log("RAJA   - Output tokens:", result.usage.completionTokens);
      console.log("RAJA   - Total tokens:", result.usage.totalTokens);
      console.log("RAJA ");
      console.log("RAJA NEW Cost-Based Calculation:");
      console.log("RAJA   - Total cost: $" + creditCalculation.costUsd.toFixed(6));
      console.log("RAJA   - Base cost per credit: $" + creditCalculation.baseCostPerCredit.toFixed(6));
      console.log("RAJA   - Credits used: " + creditCalculation.credits);
      console.log("RAJA ");
      console.log("RAJA OLD Token-Based Calculation:");
      console.log("RAJA   - Total tokens: " + result.usage.totalTokens);
      console.log("RAJA   - Credits used: " + legacyCredits);
      console.log("RAJA ");
      console.log("RAJA Difference:");
      console.log("RAJA   - Credit difference: " + (creditCalculation.credits - legacyCredits) + " (" + ((creditCalculation.credits - legacyCredits) >= 0 ? "+" : "") + (((creditCalculation.credits - legacyCredits) / legacyCredits) * 100).toFixed(1) + "%)");
      console.log("RAJA   - User pays " + (creditCalculation.credits > legacyCredits ? "MORE" : creditCalculation.credits < legacyCredits ? "LESS" : "SAME") + " with cost-based");
      console.log("RAJA =================================================");

      try {
        // Use NEW cost-based credits
        await updateUserCreditBalance(auth.userId, creditCalculation.credits, creditCalculation.costUsd);
        console.log("RAJA ✅ Credit balance updated successfully");
        console.log("RAJA    Credits deducted: " + creditCalculation.credits);
        console.log("RAJA    Actual cost: $" + creditCalculation.costUsd.toFixed(6));
      } catch (error) {
        console.error("RAJA ❌ Failed to update credit balance:", error);
        // Don't fail the request if credit tracking fails
      }
    }

    // Add rate limit headers to success response if fingerprint was provided
    let rateLimitHeaders: Record<string, string> = {};
    if (body.browserFingerprint) {
      const rateLimiter = getRateLimiter();
      const status = await rateLimiter.getRateLimitStatus(body.browserFingerprint);
      rateLimitHeaders = {
        'X-RateLimit-Limit': status.total.toString(),
        'X-RateLimit-Remaining': status.remaining.toString(),
        'X-RateLimit-Reset': status.resetAt.toISOString(),
      };
    }
    
    const headers = { ...corsHeaders, ...rateLimitHeaders };

    return NextResponse.json(result, { 
      status: 200,
      headers
    });

  } catch (error) {
    console.error("Diagram generation API error:", error);
    
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "An unexpected error occurred"
      },
      { 
        status: 500,
        headers: corsHeaders
      }
    );
  }
}

// Optionally support GET for API documentation/info
export async function GET(req: Request) {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  return NextResponse.json({
    endpoint: "/api/v1/diagrams/generate",
    version: "v1",
    method: "POST",
    description: "Generate diagrams from text prompts using D2 language",
    authentication: "API key (Authorization header) or session",
    requestBody: {
      userPrompt: "string (required) - Description of the diagram to generate",
      diagramType: "string (optional) - Type of diagram (flowchart, architecture, erd, sequence, network, workflow, uml, mindmap)",
      browserFingerprint: "string (optional) - Browser fingerprint for future rate limiting",
      useMock: "boolean (optional) - Use mock response instead of real AI generation"
    },
    response: {
      success: "boolean - Whether the generation was successful",
      svg: "string (on success) - Generated SVG diagram",
      d2Code: "string (on success) - Generated D2 code",
      text: "string (on success) - LLM response text with D2 code blocks removed",
      error: "string (on failure) - Error message",
      details: "string (on failure) - Detailed error information",
      rateLimitError: "object (on rate limit) - Rate limiting information with retryAfter"
    },
    statusCodes: {
      200: "Success - Diagram generated",
      400: "Bad Request - Invalid input",
      401: "Unauthorized - Missing or invalid authentication",
      402: "Payment Required - Insufficient credits",
      422: "Unprocessable Entity - Failed to compile D2 code",
      429: "Too Many Requests - Rate limit exceeded",
      500: "Internal Server Error - Unexpected error"
    },
    exampleRequest: {
      userPrompt: "Create a simple web application architecture with frontend, backend, and database",
      diagramType: "architecture"
    }
  }, {
    headers: corsHeaders
  });
}

