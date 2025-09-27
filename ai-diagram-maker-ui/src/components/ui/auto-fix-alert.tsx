import * as React from "react"
import { Loader2, AlertTriangle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface AutoFixAlertProps {
  className?: string
  /**
   * The current state of the auto-fix process
   */
  state: "fixing" | "success" | "failed"
  /**
   * Optional error message to display when state is "failed"
   */
  errorMessage?: string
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
    title: "Auto-fixing errors",
    defaultMessage: "I found a small problem and I'm working on fixing it for you...",
    className: "bg-primary/5 border-primary/20 text-primary-foreground",
    iconClassName: "text-primary animate-spin",
    titleClassName: "text-primary font-medium",
    messageClassName: "text-primary/80"
  },
  success: {
    icon: CheckCircle2,
    title: "Auto-fix completed",
    defaultMessage: "Successfully fixed the diagram errors!",
    className: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/30",
    iconClassName: "text-emerald-600 dark:text-emerald-400",
    titleClassName: "text-emerald-800 dark:text-emerald-300 font-medium",
    messageClassName: "text-emerald-700 dark:text-emerald-400"
  },
  failed: {
    icon: AlertTriangle,
    title: "Auto-fix failed",
    defaultMessage: "Unable to automatically fix the errors. Please try rephrasing your request or edit the code manually.",
    className: "bg-destructive/5 border-destructive/20",
    iconClassName: "text-destructive",
    titleClassName: "text-destructive font-medium",
    messageClassName: "text-destructive/80"
  }
} as const

export function AutoFixAlert({
  className,
  state,
  errorMessage,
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
        return errorMessage || config.defaultMessage
      default:
        return config.defaultMessage
    }
  }

  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center max-w-md w-full">
        <Alert 
          className={cn(
            "shadow-sm transition-all duration-200 ease-in-out",
            config.className,
            className
          )}
          {...props}
        >
          <div className="flex items-center justify-center mb-3">
            <div className={cn(
              "flex items-center justify-center w-8 h-8 rounded-full",
              state === "fixing" && "bg-primary/10 dark:bg-primary/20",
              state === "success" && "bg-emerald-100 dark:bg-emerald-900/30",
              state === "failed" && "bg-destructive/10 dark:bg-destructive/20"
            )}>
              <Icon className={cn("w-4 h-4", config.iconClassName)} />
            </div>
          </div>
          <AlertDescription className="space-y-2">
            <h3 className={cn("text-sm", config.titleClassName)}>
              {config.title}
            </h3>
            <p className={cn("text-xs leading-relaxed", config.messageClassName)}>
              {getMessage()}
            </p>
            {state === "failed" && (
              <div className="mt-3 pt-2 border-t border-destructive/20">
                <p className="text-xs text-muted-foreground">
                  You can try:
                </p>
                <ul className="text-xs text-muted-foreground mt-1 space-y-1 list-disc list-inside">
                  <li>Rephrasing your request to make a simpler diagram</li>
                  <li>Switching to Code view to manually edit the D2 code</li>
                </ul>
              </div>
            )}
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}

export default AutoFixAlert
