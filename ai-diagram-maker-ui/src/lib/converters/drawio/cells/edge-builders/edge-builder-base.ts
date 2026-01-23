/**
 * Edge cell builder base for Draw.io
 * Shared functionality for all edge/connection types
 */

import { escapeXml } from '@/lib/constants/drawio-constants';
import { MxCellEdge, type MxGeometry } from '../../xml/xml-elements';
import type { ArrowConfiguration, EdgeContext } from '../cell-builder-types';

/**
 * Base class for building edge cells
 */
export abstract class EdgeBuilder {
    protected context: EdgeContext;

    constructor(context: EdgeContext) {
        this.context = context;
    }

    abstract build(): string;

    protected getArrowConfiguration(): ArrowConfiguration {
        const { edge, isClassDiagram } = this.context;

        const hasStartArrow = edge.srcArrow && edge.srcArrow !== 'none' && edge.srcArrow !== '';
        const hasEndArrow = edge.dstArrow && edge.dstArrow !== 'none' && edge.dstArrow !== '';

        const arrowType = isClassDiagram ? 'open' : 'classic';

        return {
            startArrowType: hasStartArrow ? arrowType : 'none',
            endArrowType: hasEndArrow ? arrowType : 'none',
            startFill: isClassDiagram ? '0' : hasStartArrow ? '1' : '0',
            endFill: isClassDiagram ? '0' : hasEndArrow ? '1' : '0',
        };
    }

    protected getLabel(): string {
        return escapeXml(this.context.edge.label || '');
    }

    protected buildMxCellXml(style: string, geometry: MxGeometry): string {
        const { cellId, sourceCellId, targetCellId } = this.context;
        const label = this.getLabel();

        return new MxCellEdge()
            .id(cellId)
            .value(label)
            .style(style)
            .source(sourceCellId)
            .target(targetCellId)
            .withGeometry(geometry)
            .build();
    }
}
