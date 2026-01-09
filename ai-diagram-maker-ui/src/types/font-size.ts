import type { ComponentType, SVGProps } from 'react';

export interface FontSizeSettings {
    nodeFontSize: string;
    // Separate font sizes for each connection type
    forwardFontSize: string;        // ->
    backwardFontSize: string;       // <-
    undirectedFontSize: string;     // --
    bidirectionalFontSize: string;  // <->
    enableNodeFontSize: boolean;
    enableForwardFontSize: boolean;
    enableBackwardFontSize: boolean;
    enableUndirectedFontSize: boolean;
    enableBidirectionalFontSize: boolean;
}

export interface FontSizeEditorProps {
    d2Code: string;
    onSettingsChange: (settings: FontSizeSettings) => void;
}

export interface FontIconProps {
    onClick?: () => void;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
    title?: string;
    /** size in pixels for the svg icon (width and height) */
    size?: number;
}

// Connection type metadata for UI rendering
export interface ConnectionTypeInfo {
    key: 'forward' | 'backward' | 'undirected' | 'bidirectional';
    label: string;
    pattern: string;
    defaultSize: string;
}

export interface ConnectionTypeFontInputProps {
    type: 'forward' | 'backward' | 'undirected' | 'bidirectional';
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}
