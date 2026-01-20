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
import { convertD2Color } from '../utils/d2-extractors';
import { isSquareShape } from '../utils/shape-utils';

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

  // Find title shape if present
  const titleShape = shapes.find(s => s.id === 'title' || s.shape === 'text');

  // Filter out title/special shapes - only process participants
  const participants = shapes.filter(s => s.id !== 'title' && s.shape !== 'text');

  // Layout configuration matching reference XML
  const participantSpacing = SEQUENCE_DIAGRAM_CONSTANTS.participantSpacing;
  const participantWidth = SEQUENCE_DIAGRAM_CONSTANTS.participantWidth;
  const participantHeight = SEQUENCE_DIAGRAM_CONSTANTS.participantHeight;

  // Calculate total diagram width
  const totalDiagramWidth = (participants.length * participantSpacing) + participantWidth;

  // Center the diagram on the canvas (pageWidth from DRAWIO_CANVAS_SETTINGS)
  const canvasWidth = DRAWIO_CANVAS_SETTINGS.pageWidth;
  const startX = Math.max(40, Math.round((canvasWidth - totalDiagramWidth) / 2));

  let startY = SEQUENCE_DIAGRAM_CONSTANTS.startY;
  let messageStartY = SEQUENCE_DIAGRAM_CONSTANTS.messageStartY;
  const messageSpacing = SEQUENCE_DIAGRAM_CONSTANTS.messageSpacing;

  // Calculate dynamic lifeline length based on number of messages
  // Add minimal space at bottom after last message
  const lifelineLength = (edges.length * messageSpacing) + SEQUENCE_DIAGRAM_CONSTANTS.lifelineBottomPadding;

  // Create title box if present
  if (titleShape) {
    const titleCellId = String(cellIdCounter++);
    const titleWidth = (participants.length * participantSpacing) + participantWidth - SEQUENCE_DIAGRAM_CONSTANTS.titleWidthAdjustment;
    const titleHeight = SEQUENCE_DIAGRAM_CONSTANTS.titleHeight;
    const titleX = startX + SEQUENCE_DIAGRAM_CONSTANTS.titleXOffset;
    const titleY = 20;

    const titleFillColor = titleShape.style?.fill || DRAWIO_COLORS.sequenceTitleBg;
    const titleStrokeColor = titleShape.style?.stroke || DRAWIO_COLORS.darkGray;

    // Convert markdown content to HTML if present
    const titleContent = titleShape.markdownContent || titleShape.label || '';
    const titleHtml = titleShape.markdownContent
      ? convertMarkdownToHtml(titleContent)
      : titleContent;
    const escapedTitle = escapeXml(titleHtml);

    // Center-align markdown content (markdownContent is set when D2 language=markdown)
    const titleAlignment = titleShape.markdownContent
      ? STYLE_FRAGMENTS.alignCenterMiddle
      : `${STYLE_FRAGMENTS.alignLeftTop}${STYLE_FRAGMENTS.withSpacingLeftTop()}`;

    vertexCells.push(`        <mxCell id="${titleCellId}" value="${escapedTitle}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${titleFillColor};strokeColor=${titleStrokeColor};${titleAlignment}" vertex="1" parent="1">
          <mxGeometry x="${titleX}" y="${titleY}" width="${titleWidth}" height="${titleHeight}" as="geometry"/>
        </mxCell>`);

    // Adjust participant positions to be below title
    startY = titleY + titleHeight + SEQUENCE_DIAGRAM_CONSTANTS.titleToParticipantsSpacing;
    messageStartY = startY + participantHeight + SEQUENCE_DIAGRAM_CONSTANTS.participantsToMessagesSpacing;
  }

  // Create participants with lifelines (matching reference XML format)
  participants.forEach((participant, index) => {
    const boxCellId = String(cellIdCounter++);
    nodeIdMap.set(participant.id, boxCellId);

    const boxX = startX + (index * participantSpacing);
    const boxY = startY;
    const centerX = boxX + (participantWidth / 2);

    const escapedLabel = escapeXml(participant.label || participant.id);

    // Get participant shape from D2 (default to rectangle)
    // Note: D2 compiles "square" to "rectangle" with equal width/height
    const d2ShapeName = participant.shape || 'rectangle';
    const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[d2ShapeName] || 'rectangle';
    const baseStyle = DRAWIO_SHAPE_STYLES[drawioStyleKey];

    // Add aspect=fixed for squares to maintain square shape
    const shapeModifier = isSquareShape(participant, d2ShapeName) ? STYLE_FRAGMENTS.aspectFixed : '';

    // Get participant colors from D2 style
    const fillColor = participant.style?.fill
      ? convertD2Color(participant.style.fill, DRAWIO_COLORS.sequenceParticipantBg)
      : DRAWIO_COLORS.sequenceParticipantBg;
    const strokeColor = participant.style?.stroke
      ? convertD2Color(participant.style.stroke, DRAWIO_COLORS.black)
      : DRAWIO_COLORS.black;
    const strokeWidth = participant.style?.strokeWidth || 2;

    // Apply custom styles to base shape style
    const customStyle = generateDrawioStyle(baseStyle, {
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: strokeWidth,
    });

    // Participant box with D2 shape applied
    vertexCells.push(`        <mxCell id="${boxCellId}" value="${escapedLabel}" style="${customStyle}${shapeModifier}" vertex="1" parent="1">
          <mxGeometry x="${boxX}" y="${boxY}" width="${participantWidth}" height="${participantHeight}" as="geometry"/>
        </mxCell>`);

    // Lifeline endpoint (invisible helper)
    const endpointCellId = String(cellIdCounter++);
    vertexCells.push(`        <mxCell id="${endpointCellId}" value="" style="ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=none;strokeColor=none;" vertex="1" parent="1">
          <mxGeometry x="${centerX - 5}" y="${boxY + participantHeight + lifelineLength}" width="10" height="10" as="geometry"/>
        </mxCell>`);

    // Dashed lifeline
    const lifelineCellId = String(cellIdCounter++);
    edgeCells.push(`        <mxCell id="${lifelineCellId}" value="" style="endArrow=none;dashed=1;html=1;strokeColor=${DRAWIO_COLORS.black};" edge="1" parent="1" source="${endpointCellId}">
          <mxGeometry width="50" height="50" relative="1" as="geometry">
            <mxPoint x="${centerX}" y="${boxY + participantHeight + lifelineLength}" as="sourcePoint"/>
            <mxPoint x="${centerX}" y="${boxY + participantHeight}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`);
  });

  // Create messages between participants
  edges.forEach((edge, index) => {
    const sourceCellId = nodeIdMap.get(edge.source);
    const targetCellId = nodeIdMap.get(edge.target);

    if (sourceCellId && targetCellId) {
      const messageY = messageStartY + (index * messageSpacing);

      // Calculate source and target positions
      const sourceIndex = participants.findIndex(p => p.id === edge.source);
      const targetIndex = participants.findIndex(p => p.id === edge.target);

      const sourceX = startX + (sourceIndex * participantSpacing) + (participantWidth / 2);
      const targetX = startX + (targetIndex * participantSpacing) + (participantWidth / 2);

      // D2 arrow detection: check srcArrow and dstArrow properties
      const srcArrowValue = edge.srcArrow;
      const dstArrowValue = edge.dstArrow;

      // Check if arrows should be shown - must have a truthy value (not empty string, undefined, or 'none')
      const hasStartArrow = srcArrowValue && srcArrowValue !== 'none' && srcArrowValue !== '';
      const hasEndArrow = dstArrowValue && dstArrowValue !== 'none' && dstArrowValue !== '';

      // Determine arrow types
      const startArrowType = hasStartArrow ? 'classic' : 'none';
      const endArrowType = hasEndArrow ? 'classic' : 'none';
      const startFill = hasStartArrow ? '1' : '0';
      const endFill = hasEndArrow ? '1' : '0';

      // Get custom stroke color from D2, or use black as default
      const strokeColor = edge.style?.stroke || DRAWIO_COLORS.black;
      const strokeWidth = edge.style?.strokeWidth || 2;

      // Get stroke-dash from D2 (both snake_case and camelCase)
      const strokeDash = edge.style?.['stroke-dash'] || edge.style?.strokeDash;
      const dashStyle = strokeDash ? `dashed=1;dashPattern=${strokeDash} ${strokeDash};` : '';

      const messageCellId = String(cellIdCounter++);
      const escapedLabel = escapeXml(edge.label || '');

      const msgGeomSize = SEQUENCE_DIAGRAM_CONSTANTS.messageGeometrySize;
      edgeCells.push(`        <mxCell id="${messageCellId}" value="${escapedLabel}" style="startArrow=${startArrowType};endArrow=${endArrowType};startFill=${startFill};endFill=${endFill};html=1;strokeColor=${strokeColor};strokeWidth=${strokeWidth};${dashStyle}" edge="1" parent="1">
          <mxGeometry width="${msgGeomSize}" height="${msgGeomSize}" relative="1" as="geometry">
            <mxPoint x="${sourceX}" y="${messageY}" as="sourcePoint"/>
            <mxPoint x="${targetX}" y="${messageY}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`);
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
