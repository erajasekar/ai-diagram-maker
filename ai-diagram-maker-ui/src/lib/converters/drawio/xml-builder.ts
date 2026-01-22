/**
 * Draw.io XML builder
 * Constructs mxGraphModel XML from cell arrays
 */

import { DRAWIO_XML_HEADER, DRAWIO_XML_METADATA, DRAWIO_CANVAS_SETTINGS } from '@/lib/constants/drawio-constants';
import { buildRootCell, buildDefaultParentCell, MxFile, MxDiagram, MxGraphModel } from './xml/xml-elements';

/**
 * Build the complete Draw.io XML document
 */
export function buildDrawioXml(vertexCells: string[], edgeCells: string[]): string {
  const allCells = [
    buildRootCell(),
    buildDefaultParentCell(),
    ...vertexCells,
    ...edgeCells,
  ].join('\n');

  const graphModel = new MxGraphModel()
    .canvas(
      String(DRAWIO_CANVAS_SETTINGS.dx),
      String(DRAWIO_CANVAS_SETTINGS.dy),
      String(DRAWIO_CANVAS_SETTINGS.grid),
      String(DRAWIO_CANVAS_SETTINGS.gridSize),
      String(DRAWIO_CANVAS_SETTINGS.pageWidth),
      String(DRAWIO_CANVAS_SETTINGS.pageHeight)
    )
    .withCells(allCells)
    .build();

  const diagram = new MxDiagram()
    .diagramName(DRAWIO_XML_METADATA.diagramName)
    .diagramId(DRAWIO_XML_METADATA.diagramId)
    .withContent(graphModel)
    .build();

  return new MxFile()
    .header(DRAWIO_XML_HEADER)
    .metadata(DRAWIO_XML_METADATA.host, DRAWIO_XML_METADATA.agent, DRAWIO_XML_METADATA.version)
    .timestamp(new Date().toISOString())
    .withContent(diagram)
    .build();
}
