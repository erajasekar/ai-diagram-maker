"use client";

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ColorPicker } from '@/components/ui/ColorPicker';
import type { FormFieldProps, ColorPickerFieldProps, SelectFieldProps, StyleSectionProps, SimpleInputFieldProps } from '../../types/form-field-types';
import { DEFAULT_STYLES } from '../style-defaults';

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
export function ColorPickerField({
  id,
  label,
  value,
  onChange,
  placeholder = DEFAULT_STYLES.fill,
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

export function StyleSection({ children, title = 'Styles' }: StyleSectionProps) {
  return (
    <div className="space-y-3">
      <Label className="text-xs font-medium">{title}</Label>
      {children}
    </div>
  );
}

export function SimpleInputField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled = false,
}: SimpleInputFieldProps) {
  return (
    <div className="space-y-2">
      {label ? (
        <Label htmlFor={id} className="text-xs text-muted-foreground">
          {label}
        </Label>
      ) : null}
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="text-sm"
        disabled={disabled}
      />
    </div>
  );
}
