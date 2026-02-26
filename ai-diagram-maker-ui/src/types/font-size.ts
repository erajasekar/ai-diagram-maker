import type { ComponentType, SVGProps } from 'react';

export interface FontSizeSettings {
    nodeFontSize: string;
    connectionFontSize: string;
    enableNodeFontSize: boolean;
    enableConnectionFontSize: boolean;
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
