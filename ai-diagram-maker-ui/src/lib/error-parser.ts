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
 * Check if an error message is from user-edited code
 */
export function isUserEditedError(errorMessage: string): boolean {
  return errorMessage.startsWith("[USER_EDITED_ERROR]")
}

/**
 * Remove the user-edited error prefix from the error message
 */
export function removeUserEditedPrefix(errorMessage: string): string {
  return errorMessage.replace(/^\[USER_EDITED_ERROR\]\s*/, '')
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
 * Format JSON error details for display
 */
function formatErrorDetails(errorString: string): string {
  try {
    const parsed = JSON.parse(errorString);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return errorString;
  }
}

/**
 * Extract a simple error message from complex error details
 */
function extractSimpleMessage(errorString: string): string {
  try {
    const errors = JSON.parse(errorString);
    if (Array.isArray(errors) && errors.length > 0) {
      const firstError = errors[0];
      if (firstError.errmsg) {
        // Extract just the error message part after the location
        const match = firstError.errmsg.match(/\w+:\d+:\d+:\s*(.+)/);
        return match ? match[1].trim() : firstError.errmsg;
      }
    }
  } catch {
    // Not JSON, return as is
  }
  
  return errorString;
}

/**
 * Parse a raw error message into structured error details
 */
export function parseCompilationError(errorMessage: string, errorDetails?: string): CompilationErrorDetails {
  // For auto-fix failures, extract the original error
  let actualErrorMessage = errorMessage
  let actualErrorDetails = errorDetails
  
  // Remove user-edited prefix if present
  if (isUserEditedError(errorMessage)) {
    actualErrorMessage = removeUserEditedPrefix(errorMessage)
  }
  
  if (isAutoFixFailure(errorMessage)) {
    const originalError = extractOriginalError(errorMessage)
    if (originalError !== errorMessage) {
      actualErrorMessage = originalError
      actualErrorDetails = errorMessage // The full auto-fix message becomes the details
    }
  }
  
  // Extract a simple message for display
  const simpleMessage = extractSimpleMessage(actualErrorMessage);
  
  // Format the raw error details nicely
  const formattedDetails = formatErrorDetails(actualErrorMessage);

  return {
    message: simpleMessage,
    details: formattedDetails !== simpleMessage ? formattedDetails : (actualErrorDetails || undefined),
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
  const isUserEdited = isUserEditedError(errorMessage)
  const extractedRetries = extractRetryCount(errorMessage)
  
  return {
    isAutoFixFailure: isFailure,
    isUserEditedError: isUserEdited,
    retryCount: retryCount ?? extractedRetries.retryCount,
    maxRetries: maxRetries ?? extractedRetries.maxRetries,
  }
}
