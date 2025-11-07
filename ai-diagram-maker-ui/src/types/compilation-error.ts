/**
 * Types for compilation error handling and display
 */

export interface CompilationErrorDetails {
  /** The main error message from the compiler */
  message: string;
  /** Raw error details (formatted JSON or additional context) */
  details?: string;
}

export interface AutoFixContext {
  /** Whether this is an auto-fix failure */
  isAutoFixFailure: boolean;
  /** Whether the error is from LLM-generated code (true) or user-edited code (false) */
  isFromLLM: boolean;
  /** Number of retry attempts made */
  retryCount?: number;
  /** Maximum retries allowed */
  maxRetries?: number;
  /** The original user request that led to this error */
  originalRequest?: string;
}
