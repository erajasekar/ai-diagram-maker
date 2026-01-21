/**
 * Arrow Type Configuration
 * Determines arrow types and fills for sequence diagram messages
 */

import type { D2Edge } from '@/types/drawio';

/**
 * Arrow configuration for message edges
 */
export interface ArrowConfiguration {
    startArrowType: string;
    endArrowType: string;
    startFill: string;
    endFill: string;
}

/**
 * Arrow type determiner for message edges
 * Analyzes D2 edge properties to determine appropriate arrow styling
 */
export class ArrowTypeDeterminer {
    /**
     * Determine arrow types and fills from D2 edge properties
     */
    public determine(edge: D2Edge): ArrowConfiguration {
        const hasStartArrow = this.hasArrow(edge.srcArrow);
        const hasEndArrow = this.hasArrow(edge.dstArrow);

        return {
            startArrowType: hasStartArrow ? 'classic' : 'none',
            endArrowType: hasEndArrow ? 'classic' : 'none',
            startFill: hasStartArrow ? '1' : '0',
            endFill: hasEndArrow ? '1' : '0',
        };
    }

    /**
     * Check if arrow value indicates a visible arrow
     */
    private hasArrow(arrowValue: string | undefined): boolean {
        return !!(arrowValue && arrowValue !== 'none' && arrowValue !== '');
    }
}
