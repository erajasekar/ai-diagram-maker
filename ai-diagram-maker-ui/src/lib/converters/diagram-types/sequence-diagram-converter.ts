/**
 * Sequence diagram to Draw.io converter
 * Handles sequence diagram specific rendering with lifelines, participants, and messages
 */

import type { D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import {
  escapeXml,
  SEQUENCE_DIAGRAM_CONSTANTS,
  DRAWIO_COLORS,
  DRAWIO_XML_HEADER,
  DRAWIO_XML_METADATA,
  DRAWIO_CANVAS_SETTINGS,
  D2_TO_DRAWIO_SHAPE_MAP,
  DRAWIO_SHAPE_STYLES,
  STYLE_FRAGMENTS,
  generateDrawioStyle,
} from '@/lib/constants/drawio-constants';
import { convertMarkdownToHtml } from '../utils/markdown-utils';
import { convertD2Color } from '../drawio/d2-extractors';
import { isSquareShape } from '../utils/shape-utils';

/**
 * Calculate layout dimensions and positions for sequence diagram
 */
function calculateSequenceDiagramLayout(
  participants: D2Node[],
  edges: D2Edge[],
  titleShape?: D2Node
): {
  startX: number;
  startY: number;
  messageStartY: number;
  lifelineLength: number;
  totalDiagramWidth: number;
} {
  const participantSpacing = SEQUENCE_DIAGRAM_CONSTANTS.participantSpacing;
  const participantWidth = SEQUENCE_DIAGRAM_CONSTANTS.participantWidth;
  const participantHeight = SEQUENCE_DIAGRAM_CONSTANTS.participantHeight;
  const messageSpacing = SEQUENCE_DIAGRAM_CONSTANTS.messageSpacing;

  const totalDiagramWidth = (participants.length * participantSpacing) + participantWidth;
  const canvasWidth = DRAWIO_CANVAS_SETTINGS.pageWidth;
  const startX = Math.max(40, Math.round((canvasWidth - totalDiagramWidth) / 2));

  let startY = SEQUENCE_DIAGRAM_CONSTANTS.startY;
  let messageStartY = SEQUENCE_DIAGRAM_CONSTANTS.messageStartY;

  if (titleShape) {
    const titleY = 20;
    const titleHeight = SEQUENCE_DIAGRAM_CONSTANTS.titleHeight;
    startY = titleY + titleHeight + SEQUENCE_DIAGRAM_CONSTANTS.titleToParticipantsSpacing;
    messageStartY = startY + participantHeight + SEQUENCE_DIAGRAM_CONSTANTS.participantsToMessagesSpacing;
  }

  const lifelineLength = (edges.length * messageSpacing) + SEQUENCE_DIAGRAM_CONSTANTS.lifelineBottomPadding;

  return { startX, startY, messageStartY, lifelineLength, totalDiagramWidth };
}

/**
 * Create title cell for sequence diagram
 */
function createTitleCell(
  titleShape: D2Node,
  participants: D2Node[],
  startX: number,
  cellId: string
): string {
  const titleWidth = (participants.length * SEQUENCE_DIAGRAM_CONSTANTS.participantSpacing) +
    SEQUENCE_DIAGRAM_CONSTANTS.participantWidth - SEQUENCE_DIAGRAM_CONSTANTS.titleWidthAdjustment;
  const titleHeight = SEQUENCE_DIAGRAM_CONSTANTS.titleHeight;
  const titleX = startX + SEQUENCE_DIAGRAM_CONSTANTS.titleXOffset;
  const titleY = 20;

  const titleFillColor = titleShape.style?.fill || DRAWIO_COLORS.sequenceTitleBg;
  const titleStrokeColor = titleShape.style?.stroke || DRAWIO_COLORS.darkGray;

  const titleContent = titleShape.markdownContent || titleShape.label || '';
  const titleHtml = titleShape.markdownContent
    ? convertMarkdownToHtml(titleContent)
    : titleContent;
  const escapedTitle = escapeXml(titleHtml);

  const titleAlignment = titleShape.markdownContent
    ? STYLE_FRAGMENTS.alignCenterMiddle
    : `${STYLE_FRAGMENTS.alignLeftTop}${STYLE_FRAGMENTS.withSpacingLeftTop()}`;

  return `        <mxCell id="${cellId}" value="${escapedTitle}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${titleFillColor};strokeColor=${titleStrokeColor};${titleAlignment}" vertex="1" parent="1">
          <mxGeometry x="${titleX}" y="${titleY}" width="${titleWidth}" height="${titleHeight}" as="geometry"/>
        </mxCell>`;
}

/**
 * Create participant box cell
 */
function createParticipantCell(
  participant: D2Node,
  boxX: number,
  boxY: number,
  cellId: string
): string {
  const participantWidth = SEQUENCE_DIAGRAM_CONSTANTS.participantWidth;
  const participantHeight = SEQUENCE_DIAGRAM_CONSTANTS.participantHeight;
  const escapedLabel = escapeXml(participant.label || participant.id);

  const d2ShapeName = participant.shape || 'rectangle';
  const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[d2ShapeName] || 'rectangle';
  const baseStyle = DRAWIO_SHAPE_STYLES[drawioStyleKey];
  const shapeModifier = isSquareShape(participant, d2ShapeName) ? STYLE_FRAGMENTS.aspectFixed : '';

  const fillColor = participant.style?.fill
    ? convertD2Color(participant.style.fill, DRAWIO_COLORS.sequenceParticipantBg)
    : DRAWIO_COLORS.sequenceParticipantBg;
  const strokeColor = participant.style?.stroke
    ? convertD2Color(participant.style.stroke, DRAWIO_COLORS.black)
    : DRAWIO_COLORS.black;
  const strokeWidth = participant.style?.strokeWidth || 2;

  const customStyle = generateDrawioStyle(baseStyle, {
    fill: fillColor,
    stroke: strokeColor,
    strokeWidth: strokeWidth,
  });

  return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${customStyle}${shapeModifier}" vertex="1" parent="1">
          <mxGeometry x="${boxX}" y="${boxY}" width="${participantWidth}" height="${participantHeight}" as="geometry"/>
        </mxCell>`;
}

/**
 * Create lifeline cells (endpoint + dashed line) for a participant
 */
function createLifelineCells(
  centerX: number,
  boxY: number,
  participantHeight: number,
  lifelineLength: number,
  endpointCellId: string,
  lifelineCellId: string
): { endpointCell: string; lifelineCell: string } {
  const endpointRadius = SEQUENCE_DIAGRAM_CONSTANTS.lifelineEndpointRadius;
  const endpointSize = SEQUENCE_DIAGRAM_CONSTANTS.lifelineEndpointSize;

  const endpointCell = `        <mxCell id="${endpointCellId}" value="" style="ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=none;strokeColor=none;" vertex="1" parent="1">
          <mxGeometry x="${centerX - endpointRadius}" y="${boxY + participantHeight + lifelineLength}" width="${endpointSize}" height="${endpointSize}" as="geometry"/>
        </mxCell>`;

  const lifelineCell = `        <mxCell id="${lifelineCellId}" value="" style="endArrow=none;dashed=1;html=1;strokeColor=${DRAWIO_COLORS.black};" edge="1" parent="1" source="${endpointCellId}">
          <mxGeometry width="50" height="50" relative="1" as="geometry">
            <mxPoint x="${centerX}" y="${boxY + participantHeight + lifelineLength}" as="sourcePoint"/>
            <mxPoint x="${centerX}" y="${boxY + participantHeight}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`;

  return { endpointCell, lifelineCell };
}

/**
 * Determine arrow types and fills from D2 edge properties
 */
function determineArrowTypes(edge: D2Edge): {
  startArrowType: string;
  endArrowType: string;
  startFill: string;
  endFill: string;
} {
  const srcArrowValue = edge.srcArrow;
  const dstArrowValue = edge.dstArrow;

  const hasStartArrow = srcArrowValue && srcArrowValue !== 'none' && srcArrowValue !== '';
  const hasEndArrow = dstArrowValue && dstArrowValue !== 'none' && dstArrowValue !== '';

  return {
    startArrowType: hasStartArrow ? 'classic' : 'none',
    endArrowType: hasEndArrow ? 'classic' : 'none',
    startFill: hasStartArrow ? '1' : '0',
    endFill: hasEndArrow ? '1' : '0',
  };
}

/**
 * Create message arrow cell between participants
 */
function createMessageCell(
  edge: D2Edge,
  sourceX: number,
  targetX: number,
  messageY: number,
  cellId: string
): string {
  const arrows = determineArrowTypes(edge);
  const strokeColor = edge.style?.stroke || DRAWIO_COLORS.black;
  const strokeWidth = edge.style?.strokeWidth || 2;
  const strokeDash = edge.style?.['stroke-dash'] || edge.style?.strokeDash;
  const dashStyle = strokeDash ? `dashed=1;dashPattern=${strokeDash} ${strokeDash};` : '';
  const escapedLabel = escapeXml(edge.label || '');
  const msgGeomSize = SEQUENCE_DIAGRAM_CONSTANTS.messageGeometrySize;

  return `        <mxCell id="${cellId}" value="${escapedLabel}" style="startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};html=1;strokeColor=${strokeColor};strokeWidth=${strokeWidth};${dashStyle}" edge="1" parent="1">
          <mxGeometry width="${msgGeomSize}" height="${msgGeomSize}" relative="1" as="geometry">
            <mxPoint x="${sourceX}" y="${messageY}" as="sourcePoint"/>
            <mxPoint x="${targetX}" y="${messageY}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`;
}

/**
 * Convert sequence diagram to Draw.io XML with proper lifelines and message arrows
 * Matches reference XML format with dashed lifelines and proper participant boxes
 */
export function convertSequenceDiagramToDrawio(
  shapes: D2Node[],
  edges: D2Edge[],
  config: Required<D2ToDrawioConfig>
): string {
  let cellIdCounter = 2;
  const vertexCells: string[] = [];
  const edgeCells: string[] = [];
  const nodeIdMap = new Map<string, string>();

  const titleShape = shapes.find(s => s.id === 'title' || s.shape === 'text');
  const participants = shapes.filter(s => s.id !== 'title' && s.shape !== 'text');

  // Calculate layout dimensions
  const layout = calculateSequenceDiagramLayout(participants, edges, titleShape);
  const participantSpacing = SEQUENCE_DIAGRAM_CONSTANTS.participantSpacing;
  const participantWidth = SEQUENCE_DIAGRAM_CONSTANTS.participantWidth;
  const participantHeight = SEQUENCE_DIAGRAM_CONSTANTS.participantHeight;
  const messageSpacing = SEQUENCE_DIAGRAM_CONSTANTS.messageSpacing;

  // Create title box if present
  if (titleShape) {
    const titleCellId = String(cellIdCounter++);
    vertexCells.push(createTitleCell(titleShape, participants, layout.startX, titleCellId));
  }

  // Create participants with lifelines
  participants.forEach((participant, index) => {
    const boxCellId = String(cellIdCounter++);
    nodeIdMap.set(participant.id, boxCellId);

    const boxX = layout.startX + (index * participantSpacing);
    const centerX = boxX + (participantWidth / 2);

    // Participant box
    vertexCells.push(createParticipantCell(participant, boxX, layout.startY, boxCellId));

    // Lifeline and endpoint
    const endpointCellId = String(cellIdCounter++);
    const lifelineCellId = String(cellIdCounter++);
    const { endpointCell, lifelineCell } = createLifelineCells(
      centerX,
      layout.startY,
      participantHeight,
      layout.lifelineLength,
      endpointCellId,
      lifelineCellId
    );
    vertexCells.push(endpointCell);
    edgeCells.push(lifelineCell);
  });

  // Create messages between participants
  edges.forEach((edge, index) => {
    const sourceCellId = nodeIdMap.get(edge.source);
    const targetCellId = nodeIdMap.get(edge.target);

    if (sourceCellId && targetCellId) {
      const messageY = layout.messageStartY + (index * messageSpacing);

      const sourceIndex = participants.findIndex(p => p.id === edge.source);
      const targetIndex = participants.findIndex(p => p.id === edge.target);

      const sourceX = layout.startX + (sourceIndex * participantSpacing) + (participantWidth / 2);
      const targetX = layout.startX + (targetIndex * participantSpacing) + (participantWidth / 2);

      const messageCellId = String(cellIdCounter++);
      edgeCells.push(createMessageCell(edge, sourceX, targetX, messageY, messageCellId));
    }
  });

  return buildSequenceDiagramXml(vertexCells, edgeCells);
}

/**
 * Build XML for sequence diagram
 */
function buildSequenceDiagramXml(vertexCells: string[], edgeCells: string[]): string {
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
