import { NextResponse } from "next/server";
import { ApiError, ErrorCode } from "@/lib/types/api";

/**
 * Create a standardized error response
 * @param code - Error code
 * @param message - Human-readable error message
 * @param details - Additional error context
 * @param status - HTTP status code
 * @returns NextResponse with error payload
 */
export function createErrorResponse(
  code: ErrorCode,
  message: string,
  status: number,
  details?: Record<string, any>
): NextResponse<ApiError> {
  const error: ApiError = {
    error: code,
    message,
    ...(details && { details }),
  };

  return NextResponse.json(error, { status });
}

/**
 * Create a 401 Unauthorized error response
 */
export function unauthorizedError(message = "Invalid or missing API key"): NextResponse<ApiError> {
  return createErrorResponse(
    ErrorCode.UNAUTHORIZED,
    message,
    401,
    { header: "x-api-key", required: true }
  );
}

/**
 * Create a 404 Not Found error response
 */
export function notFoundError(resource: string, id: string): NextResponse<ApiError> {
  return createErrorResponse(
    ErrorCode.NOT_FOUND,
    `${resource} with id '${id}' not found`,
    404,
    { [resource.toLowerCase() + "Id"]: id }
  );
}

/**
 * Create a 400 Bad Request error response
 */
export function invalidRequestError(message: string, details?: Record<string, any>): NextResponse<ApiError> {
  return createErrorResponse(
    ErrorCode.INVALID_REQUEST,
    message,
    400,
    details
  );
}

/**
 * Create a 500 Internal Server Error response
 */
export function internalError(message = "An unexpected error occurred"): NextResponse<ApiError> {
  return createErrorResponse(
    ErrorCode.INTERNAL_ERROR,
    message,
    500
  );
}
