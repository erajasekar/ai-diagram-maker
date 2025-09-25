'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface BaseFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  required?: boolean
  disabled?: boolean
}

interface InputFieldProps extends BaseFieldProps {
  type?: 'text' | 'email' | 'password'
  placeholder?: string
}

interface TextareaFieldProps extends BaseFieldProps {
  placeholder?: string
  rows?: number
}

export function InputField({ 
  id, 
  label, 
  value, 
  onChange, 
  error, 
  required = false,
  disabled = false,
  type = 'text',
  placeholder 
}: InputFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className={error ? 'border-destructive' : ''}
      />
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  )
}

export function TextareaField({ 
  id, 
  label, 
  value, 
  onChange, 
  error, 
  required = false,
  disabled = false,
  placeholder,
  rows = 3 
}: TextareaFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        rows={rows}
        className={error ? 'border-destructive' : ''}
      />
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  )
}
