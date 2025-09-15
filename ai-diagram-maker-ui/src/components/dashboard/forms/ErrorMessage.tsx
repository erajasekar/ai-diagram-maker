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

  const baseClasses = "text-sm text-red-600"
  const variantClasses = variant === 'block' 
    ? "bg-red-50 p-2 rounded border border-red-200" 
    : ""

  return (
    <div className={`${baseClasses} ${variantClasses} ${className}`}>
      {message}
    </div>
  )
}
