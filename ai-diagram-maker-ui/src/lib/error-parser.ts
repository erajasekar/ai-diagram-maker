/**
 * Utility functions for parsing compilation errors into structured format
 */

import { CompilationErrorDetails, AutoFixContext } from '@/types/compilation-error'

/**
 * Check if an error message indicates an auto-fix failure
 */
export function isAutoFixFailure(errorMessage: string): boolean {
  return errorMessage.includes("Unable to automatically fix") || 
         errorMessage.includes("You can:") ||
         errorMessage.includes("Rephrase your request") ||
         errorMessage.includes("after") && errorMessage.includes("attempts")
}

/**
 * Extract original error from auto-fix failure message
 */
export function extractOriginalError(errorMessage: string): string {
  const originalErrorMatch = errorMessage.match(/Original error: (.+)$/i)
  if (originalErrorMatch) {
    return originalErrorMatch[1].trim()
  }
  return errorMessage
}

/**
 * Parse a raw error message into structured error details
 */
export function parseCompilationError(errorMessage: string, errorDetails?: string): CompilationErrorDetails {
  // For auto-fix failures, extract the original error
  let actualErrorMessage = errorMessage
  let actualErrorDetails = errorDetails
  
  if (isAutoFixFailure(errorMessage)) {
    const originalError = extractOriginalError(errorMessage)
    if (originalError !== errorMessage) {
      actualErrorMessage = originalError
      actualErrorDetails = errorMessage // The full auto-fix message becomes the details
    }
  }
  
  // Extract line and column information if present
  const lineMatch = actualErrorMessage.match(/line (\d+)/i)
  const columnMatch = actualErrorMessage.match(/column (\d+)/i)
  
  // Determine error type based on common patterns
  let errorType: CompilationErrorDetails['type'] = 'unknown'
  
  if (actualErrorMessage.toLowerCase().includes('syntax')) {
    errorType = 'syntax'
  } else if (actualErrorMessage.toLowerCase().includes('semantic') || actualErrorMessage.toLowerCase().includes('reference')) {
    errorType = 'semantic'
  } else if (actualErrorMessage.toLowerCase().includes('runtime')) {
    errorType = 'runtime'
  }

  return {
    message: actualErrorMessage,
    details: actualErrorDetails && actualErrorDetails !== actualErrorMessage ? actualErrorDetails : undefined,
    type: errorType,
    line: lineMatch ? parseInt(lineMatch[1], 10) : undefined,
    column: columnMatch ? parseInt(columnMatch[1], 10) : undefined,
  }
}

/**
 * Extract retry count from auto-fix error message
 */
export function extractRetryCount(errorMessage: string): { retryCount?: number; maxRetries?: number } {
  // Look for patterns like "after 3 attempts" or "attempt 3/3"
  const afterAttemptsMatch = errorMessage.match(/after (\d+) attempts/i)
  if (afterAttemptsMatch) {
    const attempts = parseInt(afterAttemptsMatch[1], 10)
    return {
      retryCount: attempts,
      maxRetries: attempts
    }
  }

  const attemptMatch = errorMessage.match(/attempt (\d+)\/(\d+)/i)
  if (attemptMatch) {
    return {
      retryCount: parseInt(attemptMatch[1], 10),
      maxRetries: parseInt(attemptMatch[2], 10)
    }
  }
  
  return {}
}

/**
 * Create auto-fix context from error message and retry information
 */
export function createAutoFixContext(
  errorMessage: string, 
  retryCount?: number, 
  maxRetries?: number
): AutoFixContext {
  const isFailure = isAutoFixFailure(errorMessage)
  const extractedRetries = extractRetryCount(errorMessage)
  
  return {
    isAutoFixFailure: isFailure,
    retryCount: retryCount ?? extractedRetries.retryCount,
    maxRetries: maxRetries ?? extractedRetries.maxRetries,
  }
}
