/**
 * Chat Error Handler
 * 
 * Centralized error handling for chat API operations.
 * Provides consistent error responses and logging.
 */

export interface ErrorDetails {
  message: string;
  stack?: string;
  name?: string;
  code?: string;
}

export interface ErrorResponse {
  error: string;
  details: string;
  sequenceId: number;
  timestamp: string;
  errorCode?: string;
  errorDetails?: Record<string, unknown>;
}

export interface ErrorOptions {
  statusCode?: number;
  errorCode?: string;
  details?: Record<string, unknown>;
}

/**
 * Chat Error Handler class for managing errors
 */
export class ChatErrorHandler {
  /**
   * Extract error details from unknown error
   */
  public static extractErrorDetails(error: unknown): ErrorDetails {
    if (error instanceof Error) {
      return {
        message: error.message,
        stack: error.stack,
        name: error.name,
      };
    }
    
    if (typeof error === 'string') {
      return { message: error };
    }
    
    if (typeof error === 'object' && error !== null) {
      const errorObj = error as Record<string, unknown>;
      return {
        message: String(errorObj.message || 'Unknown error'),
        stack: typeof errorObj.stack === 'string' ? errorObj.stack : undefined,
        name: typeof errorObj.name === 'string' ? errorObj.name : undefined,
        code: typeof errorObj.code === 'string' ? errorObj.code : undefined,
      };
    }
    
    return { message: 'Unknown error occurred' };
  }

  /**
   * Log error details for debugging
   */
  public static logError(error: unknown, context?: string): void {
    const details = this.extractErrorDetails(error);
    
    console.error("=== Chat API Error ===");
    if (context) {
      console.error("Context:", context);
    }
    console.error("Error details:", {
      message: details.message,
      stack: details.stack,
      name: details.name,
      code: details.code,
    });
    console.error("Timestamp:", new Date().toISOString());
  }

  /**
   * Create standardized error response
   */
  public static createErrorResponse(
    error: unknown, 
    context?: string,
    options?: ErrorOptions | number // Support legacy number parameter
  ): Response {
    const details = this.extractErrorDetails(error);
    
    // Handle legacy number parameter
    const errorOptions: ErrorOptions = typeof options === 'number' 
      ? { statusCode: options }
      : options || {};
    
    const { statusCode = 500, errorCode, details: extraDetails } = errorOptions;
    
    // Log the error
    this.logError(error, context);
    
    const errorResponse: ErrorResponse = {
      error: "Failed to process chat request",
      details: details.message,
      sequenceId: Date.now(),
      timestamp: new Date().toISOString(),
      ...(errorCode && { errorCode }),
      ...(extraDetails && { errorDetails: extraDetails }),
    };

    return new Response(
      JSON.stringify(errorResponse),
      {
        status: statusCode,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  /**
   * Create validation error response
   */
  public static createValidationErrorResponse(message: string): Response {
    return this.createErrorResponse(
      new Error(message),
      "Request Validation",
      400
    );
  }

  /**
   * Create authentication error response
   */
  public static createAuthErrorResponse(message: string = "Authentication required"): Response {
    return this.createErrorResponse(
      new Error(message),
      "Authentication",
      401
    );
  }

  /**
   * Create configuration error response
   */
  public static createConfigErrorResponse(message: string): Response {
    return this.createErrorResponse(
      new Error(message),
      "Configuration",
      500
    );
  }
}
