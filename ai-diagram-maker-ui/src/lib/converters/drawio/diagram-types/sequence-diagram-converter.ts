/**
 * Sequence diagram to Draw.io converter
 * Handles sequence diagram specific rendering with lifelines, participants, and messages
 */

import type { D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import { SEQUENCE_DIAGRAM_CONSTANTS, DRAWIO_XML_HEADER, DRAWIO_XML_METADATA, DRAWIO_CANVAS_SETTINGS } from '@/lib/constants/drawio-constants';
import { buildRootCell, buildDefaultParentCell, MxFile, MxDiagram, MxGraphModel } from '../xml/xml-elements';
import { SequenceDiagramLayoutCalculator } from './sequence-diagram/layout-calculator';
import { TitleCellBuilder, ParticipantCellBuilder, LifelineCellBuilder, MessageCellBuilder } from './sequence-diagram/sequence-cell-builders';

/**
 * Re-export for backward compatibility
 */
export { SequenceDiagramLayoutCalculator } from './sequence-diagram/layout-calculator';

/**
 * Sequence diagram XML builder
 */
class XmlBuilder {
  /**
   * Build complete Draw.io XML from cells
   */
  public build(vertexCells: string[], edgeCells: string[]): string {
    const allCells = [buildRootCell(), buildDefaultParentCell(), ...vertexCells, ...edgeCells].join('\n');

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
}

/**
 * Sequence diagram converter - main orchestrator
 */
export class SequenceDiagramConverter {
  private readonly layoutCalculator: SequenceDiagramLayoutCalculator;
  private readonly titleBuilder: TitleCellBuilder;
  private readonly participantBuilder: ParticipantCellBuilder;
  private readonly lifelineBuilder: LifelineCellBuilder;
  private readonly messageBuilder: MessageCellBuilder;
  private readonly xmlBuilder: XmlBuilder;

  constructor() {
    this.layoutCalculator = new SequenceDiagramLayoutCalculator();
    this.titleBuilder = new TitleCellBuilder();
    this.participantBuilder = new ParticipantCellBuilder();
    this.lifelineBuilder = new LifelineCellBuilder();
    this.messageBuilder = new MessageCellBuilder();
    this.xmlBuilder = new XmlBuilder();
  }

  /**
   * Convert sequence diagram to Draw.io XML
   */
  public convert(shapes: D2Node[], edges: D2Edge[], config: Required<D2ToDrawioConfig>): string {
    const { titleShape, participants } = this.separateShapes(shapes);
    const { vertexCells, edgeCells, nodeIdMap } = this.buildCells(titleShape, participants, edges);
    return this.xmlBuilder.build(vertexCells, edgeCells);
  }

  /**
   * Separate title and participant shapes
   */
  private separateShapes(shapes: D2Node[]) {
    const titleShape = shapes.find(s => s.id === 'title' || s.shape === 'text');
    const participants = shapes.filter(s => s.id !== 'title' && s.shape !== 'text');
    return { titleShape, participants };
  }

  /**
   * Build all cells for the diagram
   */
  private buildCells(titleShape: D2Node | undefined, participants: D2Node[], edges: D2Edge[]) {
    let cellId = 2;
    const vertexCells: string[] = [];
    const edgeCells: string[] = [];
    const nodeIdMap = new Map<string, string>();

    const layout = this.layoutCalculator.calculate(participants, edges, titleShape);

    // Build title
    if (titleShape) {
      vertexCells.push(this.titleBuilder.build(titleShape, participants, layout.startX, String(cellId++)));
    }

    // Build participants and lifelines
    cellId = this.buildParticipantsWithLifelines(participants, layout, nodeIdMap, vertexCells, edgeCells, cellId);

    // Build messages
    this.buildMessages(edges, participants, layout, nodeIdMap, edgeCells, cellId);

    return { vertexCells, edgeCells, nodeIdMap };
  }

  /**
   * Build participant boxes and their lifelines
   */
  private buildParticipantsWithLifelines(
    participants: D2Node[],
    layout: any,
    nodeIdMap: Map<string, string>,
    vertexCells: string[],
    edgeCells: string[],
    cellId: number
  ): number {
    const { participantSpacing, participantWidth, participantHeight } = SEQUENCE_DIAGRAM_CONSTANTS;

    participants.forEach((participant, index) => {
      const boxId = String(cellId++);
      nodeIdMap.set(participant.id, boxId);

      const boxX = layout.startX + (index * participantSpacing);
      const centerX = boxX + (participantWidth / 2);

      vertexCells.push(this.participantBuilder.build(participant, boxX, layout.startY, boxId));

      const endpointId = String(cellId++);
      const lineId = String(cellId++);
      const { endpointCell, lifelineCell } = this.lifelineBuilder.build(
        centerX, layout.startY, participantHeight, layout.lifelineLength, endpointId, lineId
      );

      vertexCells.push(endpointCell);
      edgeCells.push(lifelineCell);
    });

    return cellId;
  }

  /**
   * Build message arrows between participants
   */
  private buildMessages(
    edges: D2Edge[],
    participants: D2Node[],
    layout: any,
    nodeIdMap: Map<string, string>,
    edgeCells: string[],
    cellId: number
  ): void {
    const { participantSpacing, participantWidth, messageSpacing } = SEQUENCE_DIAGRAM_CONSTANTS;

    edges.forEach((edge, index) => {
      if (!nodeIdMap.has(edge.source) || !nodeIdMap.has(edge.target)) return;

      const sourceIndex = participants.findIndex(p => p.id === edge.source);
      const targetIndex = participants.findIndex(p => p.id === edge.target);

      const sourceX = layout.startX + (sourceIndex * participantSpacing) + (participantWidth / 2);
      const targetX = layout.startX + (targetIndex * participantSpacing) + (participantWidth / 2);
      const messageY = layout.messageStartY + (index * messageSpacing);

      edgeCells.push(this.messageBuilder.build(edge, sourceX, targetX, messageY, String(cellId++)));
    });
  }
}

// ========================================
// Legacy function exports for backward compatibility
// ========================================

/**
 * @deprecated Use SequenceDiagramConverter class instead
 */
export function convertSequenceDiagramToDrawio(
  shapes: D2Node[],
  edges: D2Edge[],
  config: Required<D2ToDrawioConfig>
): string {
  const converter = new SequenceDiagramConverter();
  return converter.convert(shapes, edges, config);
}
