/**
 * Reusable form field components for D2 element editors
 */

"use client";

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ColorPicker } from '@/components/ui/ColorPicker';

interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
}

export function FormField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  className = 'text-sm',
  min,
  max,
  disabled = false,
}: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={className}
        min={min}
        max={max}
        disabled={disabled}
      />
    </div>
  );
}

interface ColorPickerFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function ColorPickerField({
  id,
  label,
  value,
  onChange,
  placeholder = '#FFFFFF',
}: ColorPickerFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <ColorPicker
          id={`${id}-picker`}
          value={value}
          onChange={onChange}
        />
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="text-sm font-mono w-28"
        />
      </div>
    </div>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select option',
  className = 'text-sm',
  disabled = false,
}: SelectFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface StyleSectionProps {
  children: React.ReactNode;
  title?: string;
}

export function StyleSection({ children, title = 'Styles' }: StyleSectionProps) {
  return (
    <div className="space-y-3">
      <Label className="text-xs font-medium">{title}</Label>
      {children}
    </div>
  );
}

interface SimpleInputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helpText?: string;
  type?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
}

export function SimpleInputField({
  id,
  label,
  value,
  onChange,
  placeholder,
  helpText,
  type = 'text',
  min,
  max,
  disabled = false,
}: SimpleInputFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="text-sm"
        min={min}
        max={max}
        disabled={disabled}
      />
      {helpText && (
        <p className="text-xs text-muted-foreground">{helpText}</p>
      )}
    </div>
  );
}
