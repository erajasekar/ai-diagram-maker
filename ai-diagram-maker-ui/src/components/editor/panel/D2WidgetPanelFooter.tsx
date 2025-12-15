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
        return 'For ERD and UML diagrams the panel edits labels, colors and entity visibility. Schema, relationships or other structural changes must be made in the diagram source.';
    }

    if (isSequence || diagramType === 'sequence') {
        return 'For Sequence diagrams you can edit actor/lifeline names, message labels and basic visual styling (colors, fonts). Ordering and interaction structure must be edited in the diagram source.';
    }

    if (isLayer) {
        return 'For layered diagrams the panel edits layer labels, visibility and basic styles (colors, icons). Adding, removing or reordering layers requires editing the diagram source.';
    }

    if (diagramType === 'flowchart') {
        return 'For Flowchart diagrams edit node and connector labels, basic styles and visibility here. To change layout, connectors or the flow structure, edit the diagram source.';
    }

    if (diagramType === 'erd' || diagramType === 'uml') {
        return 'For ERD and UML diagrams the panel edits labels, colors and visibility. Structural schema or relationship edits require changes to the diagram source.';
    }

    if (diagramType === 'network-architecture' || diagramType === 'system-architecture') {
        return 'For architecture diagrams edit labels, icons, colors and simple annotations here. Topology, connectivity or major structural edits must be done in the diagram source.';
    }

    return 'Use the panel to edit labels, visibility, colors and simple visual properties. Structural changes (layout, topology, ordering, connectors, relationships) must be made in the diagram source.';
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
