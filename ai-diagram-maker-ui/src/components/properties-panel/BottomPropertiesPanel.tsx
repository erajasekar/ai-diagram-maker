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

/**
 * BottomPropertiesPanel - Main container for bottom properties editing
 * 
 * Displays property editors for selected elements with autosave functionality
 * Replaces the right-side widget panel with a bottom horizontal layout
 */
export function BottomPropertiesPanel({
    d2Code,
    selectedDiagramId,
    isTextSelection,
    onCodeUpdate,
    embedded = false,
}: BottomPropertiesPanelProps) {
    const diagramType = getDiagramType(d2Code);
    const { element, blockInfo } = useD2ElementParser(
        d2Code,
        selectedDiagramId,
        isTextSelection,
        diagramType
    );

    // Don't show panel if nothing is selected
    if (!element || !blockInfo) {
        return null;
    }

    const content = (
        <TooltipProvider delayDuration={0}>
            <div className={`flex items-center gap-4 overflow-x-auto ${embedded ? 'px-2 py-1 max-w-[78vw]' : 'px-6 py-3'}`}>
                {element.type === 'node' && (
                    <NodePropertiesBar
                        d2Code={d2Code}
                        element={element}
                        blockInfo={blockInfo}
                        onCodeUpdate={onCodeUpdate}
                    />
                )}

                {element.type === 'edge' && (
                    <EdgePropertiesBar
                        d2Code={d2Code}
                        element={element}
                        blockInfo={blockInfo}
                        onCodeUpdate={onCodeUpdate}
                    />
                )}

                {element.type === 'markdown' && (
                    <MarkdownPropertiesBar
                        d2Code={d2Code}
                        element={element}
                        blockInfo={blockInfo}
                        onCodeUpdate={onCodeUpdate}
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
            style={{ maxHeight: '120px' }}
        >
            {content}
        </div>
    );
}
