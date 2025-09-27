/**
 * Types for compilation error handling and display
 */

export interface CompilationErrorDetails {
  /** The main error message from the compiler */
  message: string;
  /** Additional technical details about the error */
  details?: string;
  /** The type of error (syntax, semantic, etc.) */
  type?: 'syntax' | 'semantic' | 'runtime' | 'unknown';
  /** Line number where the error occurred (if available) */
  line?: number;
  /** Column number where the error occurred (if available) */
  column?: number;
}

export interface AutoFixContext {
  /** Whether this is an auto-fix failure */
  isAutoFixFailure: boolean;
  /** Number of retry attempts made */
  retryCount?: number;
  /** Maximum retries allowed */
  maxRetries?: number;
  /** The original user request that led to this error */
  originalRequest?: string;
}
