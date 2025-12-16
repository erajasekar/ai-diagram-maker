/**
 * Type definitions for CodeEditor component
 */

export interface CodeEditorProps {
    value: string;
    onChange: (value: string) => void;
    readOnly?: boolean;
    className?: string;
}
