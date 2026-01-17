/**
 * Sequence diagram to Draw.io converter
 * Handles sequence diagram specific rendering with lifelines, participants, and messages
 */

import type { D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import { escapeXml } from '@/lib/constants/drawio-constants';
import { convertMarkdownToHtml } from '../utils/markdown-utils';
import { convertD2Color } from '../utils/d2-extractors';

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
  const participantSpacing = 150;
  const participantWidth = 80;
  const participantHeight = 50;
  const startX = 40;
  let startY = 145;
  let messageStartY = 260;
  const messageSpacing = 70;

  // Calculate dynamic lifeline length based on number of messages
  // Add minimal space (10px) at bottom after last message
  const lifelineLength = (edges.length * messageSpacing) + 10;

  // Create title box if present
  if (titleShape) {
    const titleCellId = String(cellIdCounter++);
    const titleWidth = (participants.length * participantSpacing) + participantWidth - 25;
    const titleHeight = 110;
    const titleX = startX + 25;
    const titleY = 20;

    const titleFillColor = titleShape.style?.fill || '#FFF9C4';
    const titleStrokeColor = titleShape.style?.stroke || '#666666';

    // Convert markdown content to HTML if present
    const titleContent = titleShape.markdownContent || titleShape.label || '';
    const titleHtml = titleShape.markdownContent
      ? convertMarkdownToHtml(titleContent)
      : titleContent;
    const escapedTitle = escapeXml(titleHtml);

    vertexCells.push(`        <mxCell id="${titleCellId}" value="${escapedTitle}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${titleFillColor};strokeColor=${titleStrokeColor};align=left;verticalAlign=top;spacingLeft=10;spacingTop=10;" vertex="1" parent="1">
          <mxGeometry x="${titleX}" y="${titleY}" width="${titleWidth}" height="${titleHeight}" as="geometry"/>
        </mxCell>`);

    // Adjust participant positions to be below title
    startY = titleY + titleHeight + 15;
    messageStartY = startY + participantHeight + 65;
  }

  // Create participants with lifelines (matching reference XML format)
  participants.forEach((participant, index) => {
    const boxCellId = String(cellIdCounter++);
    nodeIdMap.set(participant.id, boxCellId);

    const boxX = startX + (index * participantSpacing);
    const boxY = startY;
    const centerX = boxX + (participantWidth / 2);

    const escapedLabel = escapeXml(participant.label || participant.id);

    // Get participant colors from D2 style
    const fillColor = participant.style?.fill
      ? convertD2Color(participant.style.fill, '#C5CAE9')
      : '#C5CAE9';
    const strokeColor = participant.style?.stroke
      ? convertD2Color(participant.style.stroke, '#000000')
      : '#000000';

    // Participant box (regular rectangle, not umlLifeline)
    vertexCells.push(`        <mxCell id="${boxCellId}" value="${escapedLabel}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};" vertex="1" parent="1">
          <mxGeometry x="${boxX}" y="${boxY}" width="${participantWidth}" height="${participantHeight}" as="geometry"/>
        </mxCell>`);

    // Lifeline endpoint (invisible helper)
    const endpointCellId = String(cellIdCounter++);
    vertexCells.push(`        <mxCell id="${endpointCellId}" value="" style="ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=none;strokeColor=none;" vertex="1" parent="1">
          <mxGeometry x="${centerX - 5}" y="${boxY + participantHeight + lifelineLength}" width="10" height="10" as="geometry"/>
        </mxCell>`);

    // Dashed lifeline
    const lifelineCellId = String(cellIdCounter++);
    edgeCells.push(`        <mxCell id="${lifelineCellId}" value="" style="endArrow=none;dashed=1;html=1;strokeColor=#000000;" edge="1" parent="1" source="${endpointCellId}">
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

      // Detect response arrows (dashed) - typically going right-to-left (return messages)
      // In sequence diagrams, messages going back are typically responses
      const isResponse = sourceIndex > targetIndex;
      const arrowStyle = isResponse ? 'dashed=1;' : '';

      const messageCellId = String(cellIdCounter++);
      const escapedLabel = escapeXml(edge.label || '');

      edgeCells.push(`        <mxCell id="${messageCellId}" value="${escapedLabel}" style="endArrow=classic;html=1;strokeColor=#000000;${arrowStyle}" edge="1" parent="1">
          <mxGeometry width="50" height="50" relative="1" as="geometry">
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

  const DRAWIO_XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';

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
