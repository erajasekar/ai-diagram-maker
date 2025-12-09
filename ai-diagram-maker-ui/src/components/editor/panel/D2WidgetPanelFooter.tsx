/**
 * D2 Widget Panel Footer Component
 */

"use client";

import { Button } from '@/components/ui/button';
import InfoPanel from '@/components/ui/InfoPanel';

interface D2WidgetPanelFooterProps {
    hasChanges: boolean;
    onSave: () => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string | undefined;
}

function getInfoMessage(opts: { isStructured?: boolean; isSequence?: boolean; isLayer?: boolean; diagramType?: string | undefined }) {
    const { isStructured, isSequence, isLayer, diagramType } = opts;

    if (isStructured) {
        return 'For ERD and UML diagrams, only color properties can be edited through the widget panel.';
    }

    if (isSequence || diagramType === 'sequence') {
        return 'For Sequence diagrams, the widget panel edits labels and simple visual attributes only. Ordering and interaction structure should be changed in the diagram source.';
    }

    if (isLayer) {
        return 'For layered diagrams, the panel supports editing layer labels, visibility and basic style (colors). Structural layer changes should be done in the diagram code.';
    }

    if (diagramType === 'flowchart') {
        return 'For Flowchart diagrams, you can edit node/edge labels and basic visual properties here. To change connectors, layout or flow structure, edit the diagram source.';
    }

    if (diagramType === 'erd' || diagramType === 'uml') {
        return 'For ERD and UML diagrams, only color properties can be edited through the widget panel.';
    }

    if (diagramType === 'network-architecture' || diagramType === 'system-architecture') {
        return 'For architecture diagrams, the widget panel edits visual properties like labels, icons and colors. Topology or topology-level structural changes require editing the diagram source.';
    }

    return null;
}

export function D2WidgetPanelFooter({ hasChanges, onSave, isStructuredDiagram = false, isSequenceDiagram = false, isLayerDiagram = false, diagramType }: D2WidgetPanelFooterProps) {
    const message = getInfoMessage({ isStructured: isStructuredDiagram, isSequence: isSequenceDiagram, isLayer: isLayerDiagram, diagramType });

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
