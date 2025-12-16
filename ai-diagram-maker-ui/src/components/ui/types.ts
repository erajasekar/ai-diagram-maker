/**
 * Type definitions for UI components
 */

export interface ColorPickerProps {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
    style?: React.CSSProperties;
}

export interface InfoPanelProps {
    message: string | null | undefined;
    className?: string;
}
