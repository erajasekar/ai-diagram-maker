import type { ComponentType, SVGProps } from 'react';

export interface FontSizeSettings {
    nodeFontSize: string;
    edgeFontSize: string;
    enableNodeFontSize: boolean;
    enableEdgeFontSize: boolean;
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
