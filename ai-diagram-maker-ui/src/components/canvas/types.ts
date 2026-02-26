/**
 * Type definitions for canvas components
 */

import type { DiagramType } from '@/lib/d2-parser/constants/diagram-edit-info';
import type { ViewMode } from '@/lib/diagram-types';
import type { AspectRatio } from '@/lib/diagram-export';
import type { D2Direction } from '@/lib/d2-direction-utils';
import type { D2LayoutEngine } from '@/lib/d2-layout-utils';

export interface SvgRendererProps {
    compiledSvg: string;
    diagramContainerRef: React.RefObject<HTMLDivElement | null>;
    svgWrapperRef: React.RefObject<HTMLDivElement | null>;
    hasDragged?: boolean;
    onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
    onDoubleClick?: () => void;
    onElementClick?: (id: string, isTextClick?: boolean) => void;
    onIconClick?: (nodeId: string, iconUrl: string | null, element: SVGElement) => void;
    className?: string;
    canvasBackground?: string;
    viewMode?: 'chat' | 'code';
    diagramType?: DiagramType;
    selectedDiagramId?: string | null;
    highlightTrigger?: number;
}

export interface ZoomControlsProps {
    zoomScale: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitToPage: () => void;
    onResetZoom?: () => void;
    className?: string;
}

export interface ViewEditToggleProps {
    viewMode: ViewMode;
    onViewModeChange: (mode: ViewMode) => void;
    size?: 'mobile' | 'desktop';
}

export interface DiagramCanvasProps {
    compiledSvg: string;
    streamingD2Html: string;
    isStreamingD2: boolean;
    isAutoFixingError: boolean;
    compilationError: string;
    isErrorFromLLM: boolean;
    copySuccess: boolean;
    diagramContainerRef: React.RefObject<HTMLDivElement | null>;
    svgWrapperRef: React.RefObject<HTMLDivElement | null>;
    canvasRef: React.RefObject<HTMLDivElement | null>;
    zoomScale: number;
    hasDragged?: boolean;
    viewMode?: ViewMode;
    canvasBackground?: string;
    onCopy: () => void;
    onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
    onFitToPage: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onElementClick?: (id: string, isTextClick?: boolean) => void;
    onIconClick?: (nodeId: string, iconUrl: string | null, element: SVGElement) => void;
    diagramType?: DiagramType;
    selectedDiagramId?: string | null;
    highlightTrigger?: number;
}

export interface DiagramCanvasToolbarProps {
    /** Current color theme ID — null/undefined hides the color picker */
    colorTheme?: string | null;
    diagramColorMode?: 'light' | 'dark';
    onColorThemeApply?: (themeId: string, mode: 'light' | 'dark') => void;
    /** The full D2 code string — used to derive the current direction and font sizes */
    currentD2Code?: string;
    /** Called when the user picks a new layout direction */
    onDirectionChange?: (direction: D2Direction) => void;
    /** Currently selected layout engine for this diagram session */
    selectedLayoutEngine?: D2LayoutEngine;
    /** Called when the user picks a different layout engine */
    onLayoutEngineChange?: (engine: D2LayoutEngine) => void;
    /** Called when font size is changed via the toolbar picker */
    onFontSizeChange?: (nodeFontSize: string | null, connectionFontSize: string | null) => void;
}

export interface DiagramCanvasHeaderProps {
    currentD2Code: string;
    compiledSvg: string;
    copySuccess: boolean;
    onCopy: () => void;
    onExportSvg: () => void;
    onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
    onExportDrawio?: () => void;
    onFullscreen?: () => void;
    // View/Edit mode toggle
    viewMode?: ViewMode;
    onViewModeChange?: (mode: ViewMode) => void;
    // Font size — applied directly via toolbar popover
    onFontSizeChange?: (nodeFontSize: string | null, connectionFontSize: string | null) => void;
    // Color theme picker — null/undefined hides the picker (legacy diagrams with unknown theme)
    colorTheme?: string | null;
    diagramColorMode?: 'light' | 'dark';
    onColorThemeApply?: (themeId: string, mode: 'light' | 'dark') => void;
    // Direction picker
    onDirectionChange?: (direction: D2Direction) => void;
    // Layout engine picker
    selectedLayoutEngine?: D2LayoutEngine;
    onLayoutEngineChange?: (engine: D2LayoutEngine) => void;
    // Revision viewer props
    showRevisionNavigator?: boolean;
    currentRevisionVersion?: number;
    latestRevisionVersion?: number;
    totalRevisions?: number;
    isViewingLatest?: boolean;
    onPreviousRevision?: () => void;
    onNextRevision?: () => void;
    onRevertRevision?: () => void;
    isReverting?: boolean;
}

export interface DiagramEditToolbarProps {
    /** The currently selected node ID */
    selectedNodeId: string;
    /** Whether the node already has an icon assigned */
    hasIcon: boolean;
    /** Whether the icon picker popover is open */
    isPickerOpen: boolean;
    /** Current icon URL on the node (null if none) */
    currentIconUrl: string | null;
    /** The full D2 code string (used by IconPickerModal for context) */
    d2Code: string;
    /** Open the picker for a given node — pass currentIconUrl or null for "add" */
    onOpenPicker: (nodeId: string, currentIconUrl: string | null) => void;
    /** Close the picker */
    onClosePicker: () => void;
    /** Called when the user selects an icon in the picker */
    onSelectIcon: (iconUrl: string) => void;
    /** Called when the user clicks Delete icon */
    onDeleteIcon: () => void;
    /** Whether to show icon action buttons */
    showIconActions?: boolean;
    /** Selection metadata for embedded properties bar */
    selectedDiagramId?: string | null;
    isTextSelection?: boolean;
    /** Callback for properties updates */
    onCodeUpdate?: (newCode: string) => Promise<void> | void;
}
