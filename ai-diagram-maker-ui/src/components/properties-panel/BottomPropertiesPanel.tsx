"use client";

import React from 'react';
import { useD2ElementParser } from '@/components/editor/hooks/useD2ElementParser';
import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { TooltipProvider } from '@/components/ui/tooltip';
// Property bar components
import { NodePropertiesBar } from './NodePropertiesBar';
import { EdgePropertiesBar } from './EdgePropertiesBar';
import { MarkdownPropertiesBar } from './MarkdownPropertiesBar';
import type { BottomPropertiesPanelProps } from './types';
import { PANEL_MAX_HEIGHT, CONTENT_EMBEDDED_CLASS, CONTENT_DEFAULT_CLASS, CONTENT_EMBEDDED_GAP_CLASS } from './constants';
import type { ReactNode } from 'react';

/**
 * BottomPropertiesPanel - Main container for bottom properties editing
 * 
 * Displays property editors for selected elements with autosave functionality
 * Replaces the right-side widget panel with a bottom horizontal layout
 * When embedded and toolbarMiddle is provided: label first, then spacer, then toolbarMiddle, then shape/color controls
 */
export function BottomPropertiesPanel({
    d2Code,
    selectedDiagramId,
    isTextSelection,
    onCodeUpdate,
    embedded = false,
    toolbarMiddle,
    toolbarLeft,
    toolbarIconGroup,
    toolbarAfterShape,
    toolbarContainerGroup,
    toolbarEnd,
    edgeToolbarMiddle,
}: BottomPropertiesPanelProps) {
    const diagramType = getDiagramType(d2Code);
    const { element, blockInfo } = useD2ElementParser(
        d2Code,
        selectedDiagramId,
        isTextSelection,
        diagramType
    );

    // Don't show panel if nothing is selected or if element is synthetic (no editable source).
    // Allow synthetic edges so connection clicks in sequence diagrams can open the bottom bar.
    if (!element || !blockInfo) {
        return null;
    }
    if (blockInfo.synthetic && element.type !== 'edge') {
        return null;
    }

    const content = (
        <TooltipProvider delayDuration={0}>
            <div className={`flex items-center overflow-x-auto ${embedded ? CONTENT_EMBEDDED_CLASS : CONTENT_DEFAULT_CLASS} ${embedded ? CONTENT_EMBEDDED_GAP_CLASS : 'gap-4'} ${embedded && (toolbarMiddle || toolbarLeft || toolbarIconGroup || toolbarAfterShape || toolbarContainerGroup || toolbarEnd) ? 'flex-1 min-w-0 w-full' : ''}`}>
                {element.type === 'node' && (
                    <NodePropertiesBar
                        d2Code={d2Code}
                        element={element}
                        blockInfo={blockInfo}
                        onCodeUpdate={onCodeUpdate}
                        toolbarMiddle={embedded ? toolbarMiddle : undefined}
                        toolbarLeft={embedded ? toolbarLeft : undefined}
                        toolbarIconGroup={embedded ? toolbarIconGroup : undefined}
                        toolbarAfterShape={embedded ? toolbarAfterShape : undefined}
                        toolbarContainerGroup={embedded ? toolbarContainerGroup : undefined}
                        toolbarEnd={embedded ? toolbarEnd : undefined}
                        embeddedTriggerVariant={embedded ? 'ghost' : undefined}
                    />
                )}

                {element.type === 'edge' && (
                    <EdgePropertiesBar
                        d2Code={d2Code}
                        element={element}
                        blockInfo={blockInfo}
                        onCodeUpdate={onCodeUpdate}
                        toolbarLeft={embedded ? toolbarLeft : undefined}
                        toolbarMiddle={embedded ? (edgeToolbarMiddle ?? toolbarMiddle) : undefined}
                        toolbarEnd={embedded ? toolbarEnd : undefined}
                        embeddedTriggerVariant={embedded ? 'ghost' : undefined}
                    />
                )}

                {element.type === 'markdown' && (
                    <MarkdownPropertiesBar
                        d2Code={d2Code}
                        element={element}
                        blockInfo={blockInfo}
                        onCodeUpdate={onCodeUpdate}
                        embeddedTriggerVariant={embedded ? 'ghost' : undefined}
                    />
                )}
            </div>
        </TooltipProvider>
    );

    if (embedded) {
        return content;
    }

    return (
        <div
            className="fixed bottom-0 left-0 right-0 bg-background border-t border-border shadow-lg z-30"
            style={{ maxHeight: PANEL_MAX_HEIGHT }}
        >
            {content}
        </div>
    );
}
