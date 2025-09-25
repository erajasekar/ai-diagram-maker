'use client'

interface ErrorMessageProps {
  message?: string
  variant?: 'inline' | 'block'
  className?: string
}

export function ErrorMessage({ 
  message, 
  variant = 'inline',
  className = '' 
}: ErrorMessageProps) {
  if (!message) return null

  const baseClasses = "text-sm text-destructive"
  const variantClasses = variant === 'block' 
    ? "bg-destructive/10 p-2 rounded border border-destructive/20" 
    : ""

  return (
    <div className={`${baseClasses} ${variantClasses} ${className}`}>
      {message}
    </div>
  )
}
