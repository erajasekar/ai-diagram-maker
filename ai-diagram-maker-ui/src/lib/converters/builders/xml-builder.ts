/**
 * Draw.io XML builder
 * Constructs mxGraphModel XML from cell arrays
 */

import { DRAWIO_XML_HEADER, DRAWIO_XML_METADATA, DRAWIO_CANVAS_SETTINGS } from '@/lib/constants/drawio-constants';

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
<mxfile host="${DRAWIO_XML_METADATA.host}" modified="${new Date().toISOString()}" agent="${DRAWIO_XML_METADATA.agent}" version="${DRAWIO_XML_METADATA.version}">
  <diagram name="${DRAWIO_XML_METADATA.diagramName}" id="${DRAWIO_XML_METADATA.diagramId}">
    <mxGraphModel dx="${DRAWIO_CANVAS_SETTINGS.dx}" dy="${DRAWIO_CANVAS_SETTINGS.dy}" grid="${DRAWIO_CANVAS_SETTINGS.grid}" gridSize="${DRAWIO_CANVAS_SETTINGS.gridSize}" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${DRAWIO_CANVAS_SETTINGS.pageWidth}" pageHeight="${DRAWIO_CANVAS_SETTINGS.pageHeight}" math="0" shadow="0">
      <root>
${allCells}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
}
