"use client";

import { Button } from '@/components/ui/button';
import InfoPanel from '@/components/ui/InfoPanel';
import { getDiagramEditInfoMessage } from '@/lib/d2-parser/constants/diagram-edit-info';
import type { D2WidgetPanelFooterProps } from '../types/panel-types';

export function D2WidgetPanelFooter({
    hasChanges,
    onSave,
    isStructuredDiagram = false,
    isSequenceDiagram = false,
    isLayerDiagram = false,
    diagramType,
    fontSizeMode = false,
}: D2WidgetPanelFooterProps) {
    const message = getDiagramEditInfoMessage(
        isStructuredDiagram,
        isSequenceDiagram,
        isLayerDiagram,
        diagramType,
        fontSizeMode
    );

    return (
        <div className="px-4 py-3 border-t border-border">
            <InfoPanel message={message} />
            <div className="flex items-center justify-end gap-2">
                <Button
                    variant={hasChanges ? "default" : "secondary"}
                    size="sm"
                    disabled={!hasChanges}
                    onClick={onSave}
                    className="text-xs"
                >
                    Save Changes
                </Button>
            </div>
        </div>
    );
}
