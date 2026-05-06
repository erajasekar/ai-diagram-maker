/**
 * Type definitions for canvas components
 */

import type { DiagramType } from '@/lib/d2-parser/constants/diagram-edit-info';
import type { AspectRatio, PdfPageOrientation } from '@/lib/diagram-export';
import type { D2Direction } from '@/lib/d2-direction-utils';
import type { D2LayoutEngine } from '@/lib/d2-layout-utils';
import type { D2LookMode } from '@/lib/d2-look-utils';

export interface SvgRendererProps {
    compiledSvg: string;
    diagramContainerRef: React.RefObject<HTMLDivElement | null>;
    svgWrapperRef: React.RefObject<HTMLDivElement | null>;
    /** When provided, enables mouse/touch drag-to-pan (used by fullscreen viewer only) */
    onStartDrag?: (e: React.MouseEvent | React.TouchEvent) => void;
    hasDragged?: boolean;
    onDoubleClick?: () => void;
    onElementClick?: (id: string, isTextClick?: boolean) => void;
    onIconClick?: (nodeId: string, iconUrl: string | null, element: SVGElement) => void;
    className?: string;
    canvasBackground?: string;
    diagramType?: DiagramType;
    selectedDiagramId?: string | null;
    highlightTrigger?: number;
    /** Element id under the mouse (for hover highlight). When set and !== selectedDiagramId, a softer highlight is shown. Connection/edge only, not nodes. */
    hoveredDiagramId?: string | null;
    /** Called when the pointer moves over the diagram to report the element id under the cursor, or null when leaving. */
    onElementHover?: (id: string | null) => void;
    /** When a node is selected, show + handle below it; callbacks for add child / drag-to-connect */
    onAddChildNode?: () => void;
    onConnectToNode?: (sourceNodeId: string, targetNodeId: string) => void;
    /** Current zoom scale (wrapper has transform scale); used to position + handle in wrapper-local coords */
    zoomScale?: number;
}

export interface ZoomControlsProps {
    zoomScale: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitToPage: () => void;
    onResetZoom?: () => void;
    className?: string;
    /** When set, renders a fullscreen control in the same floating panel as zoom. */
    onFullscreen?: () => void;
    fullscreenDisabled?: boolean;
    fullscreenButtonId?: string;
    /** Hide zoom in/out/fit/reset (e.g. tour anchors before first compile). Fullscreen still shows when `onFullscreen` is set. */
    hideZoomButtons?: boolean;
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
    canvasBackground?: string;
    onCopy: () => void;
    onFitToPage: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onElementClick?: (id: string, isTextClick?: boolean) => void;
    onIconClick?: (nodeId: string, iconUrl: string | null, element: SVGElement) => void;
    diagramType?: DiagramType;
    selectedDiagramId?: string | null;
    highlightTrigger?: number;
    hoveredDiagramId?: string | null;
    onElementHover?: (id: string | null) => void;
    onAddChildNode?: () => void;
    onConnectToNode?: (sourceNodeId: string, targetNodeId: string) => void;
    onFullscreen?: () => void;
    /** Tour anchors: show disabled fullscreen when diagram not compiled yet */
    onboardingTourAnchors?: boolean;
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
    /** Currently selected look mode (Classic/Sketch) */
    selectedLook?: D2LookMode;
    /** Called when the user picks a different look mode */
    onLookChange?: (look: D2LookMode) => void;
    /** When set, coach-mark targets use suffixed ids so mobile/desktop duplicate toolbars stay unique. */
    onboardingLayout?: 'mobile' | 'desktop';
}

export interface DiagramCanvasHeaderProps {
    currentD2Code: string;
    compiledSvg: string;
    copySuccess: boolean;
    onCopy: () => void;
    onExportSvg: () => void;
    onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
    onExportPdf: (orientation: PdfPageOrientation) => Promise<void>;
    onExportDrawio?: () => void;
    onExportMermaid?: () => void | Promise<void>;
    canExportPng?: boolean;
    canExportPdf?: boolean;
    canExportMermaid?: boolean;
    canExportDrawio?: boolean;
    canPublishImage?: boolean;
    onUpgradeRequired?: (location: string) => void;
    /** Publish diagram as public PNG URL (embed link). Only show when diagram is saved. */
    onPublish?: () => Promise<void>;
    /** Unpublish diagram (remove public link). Shown when diagram is published. */
    onUnpublish?: () => Promise<void>;
    /** Whether the diagram is currently published (shows Unpublish when true). */
    isPublished?: boolean;
    /** When true and published, show Republish button (title or diagram content changed since last publish). */
    showRepublish?: boolean;
    /** Selected size/aspect ratio for publish/republish (required first publish). */
    publishAspectRatio?: AspectRatio | null;
    /** Update the selected publish size/aspect ratio. */
    onPublishAspectRatioChange?: (aspectRatio: AspectRatio) => void;
    /** Full public URL of the published image (available after first publish or on load for already-published diagrams). */
    publishedUrl?: string | null;
    // Diagram title — shown in canvas header, synced with chat panel title
    diagramTitle?: string;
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
    // Look picker (Classic/Sketch) — shadow/animate moved to bottom context bar
    selectedLook?: D2LookMode;
    onLookChange?: (look: D2LookMode) => void;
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
    /**
     * While the product tour runs on an empty diagram, render toolbar + publish/export
     * (+ revision row) so coach-mark steps can resolve. Fullscreen target lives on the canvas zoom panel.
     */
    onboardingTourAnchors?: boolean;
}

export interface DiagramEditToolbarProps {
    /** The currently selected node ID (or edge id like "a -> b" when edge selected) */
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
    /** Show shadow toggle (when node selected) */
    showShadowButton?: boolean;
    /** Whether the selected node has shadow enabled */
    shadowEnabled?: boolean;
    /** Called when user clicks shadow button (toggles shadow for selected node) */
    onShadowToggle?: () => void;
    /** Show animate toggle (when connection/edge selected) */
    showAnimateButton?: boolean;
    /** Whether the selected connection type has animation enabled */
    animateEnabled?: boolean;
    /** Called when user clicks animate button (toggles animation for selected connection type) */
    onAnimateToggle?: () => void;
    /** Show delete button (node or connection depending on selection) */
    showDeleteButton?: boolean;
    /** Called when user deletes the selected node (and its connections) */
    onDeleteNode?: () => void;
    /** Called when user deletes the selected connection */
    onDeleteConnection?: () => void;
    /** Show "Move to container" when a node is selected */
    showMoveToContainerButton?: boolean;
    /** List of existing containers { id, label }; empty when none */
    containerOptions?: { id: string; label: string }[];
    /** Called when user picks a container to move the selected node into, or null to create new */
    onMoveToContainer?: (containerId: string | null) => void;
    /** Show "Remove from container" when selected node is inside a container */
    showRemoveFromContainerButton?: boolean;
    /** Called when user removes the selected node from its container (move to top level) */
    onRemoveFromContainer?: () => void;
    /** Show "Delete container" when selected node is a container (has children) */
    showDeleteContainerButton?: boolean;
    /** Called when user deletes the selected container (children moved to top level) */
    onDeleteContainer?: () => void;
}
