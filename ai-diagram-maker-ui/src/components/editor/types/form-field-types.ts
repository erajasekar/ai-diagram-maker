/**
 * Type definitions for form field components
 */

export interface FormFieldProps {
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

export interface ColorPickerFieldProps {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

export interface SelectFieldProps {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: readonly { value: string; label: string }[];
    placeholder?: string;
    className?: string;
    disabled?: boolean;
}

export interface StyleSectionProps {
    children: React.ReactNode;
    title?: string;
}

export interface SimpleInputFieldProps {
    id: string;
    label?: string;
    type?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
}
