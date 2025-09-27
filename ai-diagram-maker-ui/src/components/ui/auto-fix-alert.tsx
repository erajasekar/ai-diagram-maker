import * as React from "react"
import { Loader2, AlertTriangle, CheckCircle2, Code, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CompilationErrorDetails, AutoFixContext } from "@/types/compilation-error"

interface AutoFixAlertProps {
  className?: string
  /**
   * The current state of the auto-fix process
   */
  state: "fixing" | "success" | "failed"
  /**
   * Compilation error details when state is "failed"
   */
  errorDetails?: CompilationErrorDetails
  /**
   * Auto-fix context information
   */
  autoFixContext?: AutoFixContext
  /**
   * Optional success message to display when state is "success"
   */
  successMessage?: string
  /**
   * Custom message for the fixing state
   */
  fixingMessage?: string
}

const stateConfig = {
  fixing: {
    icon: Loader2,
    title: "Auto-fixing diagram",
    defaultMessage: "Analyzing the compilation error and generating a fix...",
    className: "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30",
    iconClassName: "text-blue-600 dark:text-blue-400 animate-spin",
    titleClassName: "text-blue-800 dark:text-blue-300 font-medium",
    messageClassName: "text-blue-700 dark:text-blue-400"
  },
  success: {
    icon: CheckCircle2,
    title: "Auto-fix completed",
    defaultMessage: "Successfully fixed the diagram compilation errors.",
    className: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/30",
    iconClassName: "text-emerald-600 dark:text-emerald-400",
    titleClassName: "text-emerald-800 dark:text-emerald-300 font-medium",
    messageClassName: "text-emerald-700 dark:text-emerald-400"
  },
  failed: {
    icon: AlertTriangle,
    title: "Unable to auto-fix diagram",
    defaultMessage: "The automatic fix attempts have been exhausted. Manual intervention is required.",
    className: "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800/30",
    iconClassName: "text-red-600 dark:text-red-400",
    titleClassName: "text-red-800 dark:text-red-300 font-medium",
    messageClassName: "text-red-700 dark:text-red-400"
  }
} as const

/**
 * Component for displaying error details in a collapsible format
 */
function ErrorDetailsSection({ errorDetails }: { errorDetails: CompilationErrorDetails }) {
  const [isExpanded, setIsExpanded] = React.useState(false)
  
  return (
    <div className="mt-3 pt-3 border-t border-red-200 dark:border-red-800/30">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
      >
        <Code className="w-3 h-3" />
        <span>View error details</span>
        <div className={cn("transition-transform", isExpanded && "rotate-180")}>
          ▼
        </div>
      </button>
      
      {isExpanded && (
        <div className="mt-2 p-3 bg-red-50 dark:bg-red-950/30 rounded-md border border-red-200 dark:border-red-800/50">
          <div className="space-y-2">
            <div>
              <span className="text-xs font-medium text-red-800 dark:text-red-300">Error:</span>
              <p className="text-xs text-red-700 dark:text-red-400 mt-1 font-mono bg-white dark:bg-red-950/50 p-2 rounded border">
                {errorDetails.message}
              </p>
            </div>
            
            {errorDetails.details && errorDetails.details !== errorDetails.message && (
              <div>
                <span className="text-xs font-medium text-red-800 dark:text-red-300">Technical details:</span>
                <p className="text-xs text-red-700 dark:text-red-400 mt-1 font-mono bg-white dark:bg-red-950/50 p-2 rounded border">
                  {errorDetails.details}
                </p>
              </div>
            )}
            
            {(errorDetails.line || errorDetails.column) && (
              <div>
                <span className="text-xs font-medium text-red-800 dark:text-red-300">Location:</span>
                <p className="text-xs text-red-700 dark:text-red-400 mt-1">
                  {errorDetails.line && `Line ${errorDetails.line}`}
                  {errorDetails.line && errorDetails.column && ', '}
                  {errorDetails.column && `Column ${errorDetails.column}`}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function AutoFixAlert({
  className,
  state,
  errorDetails,
  autoFixContext,
  successMessage,
  fixingMessage,
  ...props
}: AutoFixAlertProps) {
  const config = stateConfig[state]
  const Icon = config.icon
  
  const getMessage = () => {
    switch (state) {
      case "fixing":
        return fixingMessage || config.defaultMessage
      case "success":
        return successMessage || config.defaultMessage
      case "failed":
        if (autoFixContext?.isAutoFixFailure) {
          const retryInfo = autoFixContext.retryCount && autoFixContext.maxRetries 
            ? ` after ${autoFixContext.retryCount} attempts`
            : ''
          return `Automatic error correction failed${retryInfo}. The diagram contains compilation errors that require manual review.`
        }
        return config.defaultMessage
      default:
        return config.defaultMessage
    }
  }

  const getRetryInfo = () => {
    if (state === "fixing" && autoFixContext?.retryCount && autoFixContext.maxRetries) {
      return `Attempt ${autoFixContext.retryCount} of ${autoFixContext.maxRetries}`
    }
    return null
  }

  return (
    <div className="flex items-center justify-center h-full p-4">
      <div className="text-center max-w-lg w-full">
        <Alert 
          className={cn(
            "shadow-lg transition-all duration-200 ease-in-out text-left",
            config.className,
            className
          )}
          {...props}
        >
          <AlertDescription className="space-y-3">
            {/* Header with icon and title */}
            <div className="flex items-center gap-3">
              <Icon className={cn("w-5 h-5 flex-shrink-0", config.iconClassName)} />
              <div className="flex-1">
                <h3 className={cn("text-sm font-semibold", config.titleClassName)}>
                  {config.title}
                </h3>
                {getRetryInfo() && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {getRetryInfo()}
                  </p>
                )}
              </div>
            </div>
            
            {/* Main message */}
            <p className={cn("text-sm leading-relaxed", config.messageClassName)}>
              {getMessage()}
            </p>
            
            {/* Error details section for failed state */}
            {state === "failed" && errorDetails && (
              <ErrorDetailsSection errorDetails={errorDetails} />
            )}
            
            {/* Action suggestions for failed state */}
            {state === "failed" && (
              <div className="mt-4 pt-3 border-t border-red-200 dark:border-red-800/30">
                <div className="flex items-start gap-2">
                  <RefreshCw className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-red-800 dark:text-red-300 mb-2">
                      Next steps:
                    </p>
                    <div className="space-y-1.5">
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-red-600 dark:text-red-400">1.</span>
                        <span className="text-xs text-red-700 dark:text-red-400">
                          Try rephrasing your request with simpler language or fewer elements
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-red-600 dark:text-red-400">2.</span>
                        <span className="text-xs text-red-700 dark:text-red-400">
                          Switch to Code view to manually edit the D2 diagram code
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-red-600 dark:text-red-400">3.</span>
                        <span className="text-xs text-red-700 dark:text-red-400">
                          Check the error details above for specific syntax issues
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}

export default AutoFixAlert
