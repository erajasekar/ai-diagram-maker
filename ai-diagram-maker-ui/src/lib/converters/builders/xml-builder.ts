/**
 * Draw.io XML builder
 * Constructs mxGraphModel XML from cell arrays
 */

import { DRAWIO_XML_HEADER } from '@/lib/constants/drawio-constants';

/**
 * Build the complete Draw.io XML document
 */
export function buildDrawioXml(vertexCells: string[], edgeCells: string[]): string {
  const allCells = [
    '        <mxCell id="0"/>',
    '        <mxCell id="1" parent="0"/>',
    ...vertexCells,
    ...edgeCells,
  ].join('\n');

  return `${DRAWIO_XML_HEADER}
<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="D2 Diagram Maker" version="24.0.0">
  <diagram name="Page-1" id="page-1">
    <mxGraphModel dx="1434" dy="844" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169" math="0" shadow="0">
      <root>
${allCells}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
}
