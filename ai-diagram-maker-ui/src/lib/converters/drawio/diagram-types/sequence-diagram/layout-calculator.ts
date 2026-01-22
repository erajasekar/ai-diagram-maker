/**
 * Sequence Diagram Layout Calculator
 * Calculates positions and dimensions for sequence diagram elements
 */

import type { D2Node, D2Edge } from '@/types/drawio';
import { SEQUENCE_DIAGRAM_CONSTANTS, DRAWIO_CANVAS_SETTINGS } from '@/lib/constants/drawio-constants';

/**
 * Layout dimensions for sequence diagram
 */
export interface LayoutDimensions {
    startX: number;
    startY: number;
    messageStartY: number;
    lifelineLength: number;
    totalDiagramWidth: number;
}

/**
 * Sequence diagram layout calculator
 * Determines horizontal and vertical positioning for all elements
 */
export class SequenceDiagramLayoutCalculator {
    /**
     * Calculate complete layout dimensions for the diagram
     */
    public calculate(
        participants: D2Node[],
        edges: D2Edge[],
        titleShape?: D2Node
    ): LayoutDimensions {
        const horizontalLayout = this.calculateHorizontalLayout(participants);
        const verticalLayout = this.calculateVerticalLayout(titleShape);
        const lifelineLength = this.calculateLifelineLength(edges);

        return {
            ...horizontalLayout,
            ...verticalLayout,
            lifelineLength,
        };
    }

    /**
     * Calculate horizontal positioning (X-axis)
     */
    private calculateHorizontalLayout(participants: D2Node[]) {
        const { participantSpacing, participantWidth } = SEQUENCE_DIAGRAM_CONSTANTS;
        const totalDiagramWidth = (participants.length * participantSpacing) + participantWidth;
        const canvasWidth = DRAWIO_CANVAS_SETTINGS.pageWidth;
        const startX = Math.max(40, Math.round((canvasWidth - totalDiagramWidth) / 2));

        return { startX, totalDiagramWidth };
    }

    /**
     * Calculate vertical positioning (Y-axis)
     */
    private calculateVerticalLayout(titleShape?: D2Node) {
        if (!titleShape) {
            return {
                startY: SEQUENCE_DIAGRAM_CONSTANTS.startY,
                messageStartY: SEQUENCE_DIAGRAM_CONSTANTS.messageStartY,
            };
        }

        const { titleHeight, titleToParticipantsSpacing, participantHeight, participantsToMessagesSpacing } =
            SEQUENCE_DIAGRAM_CONSTANTS;

        const titleY = 20;
        const startY = titleY + titleHeight + titleToParticipantsSpacing;
        const messageStartY = startY + participantHeight + participantsToMessagesSpacing;

        return { startY, messageStartY };
    }

    /**
     * Calculate lifeline length based on message count
     */
    private calculateLifelineLength(edges: D2Edge[]): number {
        const { messageSpacing, lifelineBottomPadding } = SEQUENCE_DIAGRAM_CONSTANTS;
        return (edges.length * messageSpacing) + lifelineBottomPadding;
    }
}
