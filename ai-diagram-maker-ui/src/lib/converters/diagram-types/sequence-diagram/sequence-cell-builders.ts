/**
 * Sequence Diagram Cell Builders
 * Builds XML cells for title, participants, lifelines, and messages
 */

import type { D2Node, D2Edge } from '@/types/drawio';
import {
  escapeXml,
  SEQUENCE_DIAGRAM_CONSTANTS,
  DRAWIO_COLORS,
  D2_TO_DRAWIO_SHAPE_MAP,
  DRAWIO_SHAPE_STYLES,
  STYLE_FRAGMENTS,
  generateDrawioStyle,
} from '@/lib/constants/drawio-constants';
import { MarkdownToHtmlConverter } from '../../drawio/markdown/markdown-utils';
import { D2ColorConverter } from '../../drawio/d2-extractors';
import { isSquareShape } from '../../drawio/shape-utils';
import { ArrowTypeFactory, type ArrowTypeDeterminer } from './arrow-types';

/**
 * Title cell builder for sequence diagrams
 */
export class TitleCellBuilder {
  private readonly markdownConverter: MarkdownToHtmlConverter;

  constructor() {
    this.markdownConverter = new MarkdownToHtmlConverter();
  }

  /**
   * Create title cell XML
   */
  public build(titleShape: D2Node, participants: D2Node[], startX: number, cellId: string): string {
    const width = (participants.length * SEQUENCE_DIAGRAM_CONSTANTS.participantSpacing) +
      SEQUENCE_DIAGRAM_CONSTANTS.participantWidth - SEQUENCE_DIAGRAM_CONSTANTS.titleWidthAdjustment;

    const x = startX + SEQUENCE_DIAGRAM_CONSTANTS.titleXOffset;
    const y = 20;
    const height = SEQUENCE_DIAGRAM_CONSTANTS.titleHeight;

    const fillColor = titleShape.style?.fill || DRAWIO_COLORS.sequenceTitleBg;
    const strokeColor = titleShape.style?.stroke || DRAWIO_COLORS.darkGray;

    const content = this.prepareContent(titleShape);
    const alignment = titleShape.markdownContent
      ? STYLE_FRAGMENTS.alignCenterMiddle
      : `${STYLE_FRAGMENTS.alignLeftTop}${STYLE_FRAGMENTS.withSpacingLeftTop()}`;

    return `        <mxCell id="${cellId}" value="${content}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};${alignment}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${width}" height="${height}" as="geometry"/>
        </mxCell>`;
  }

  private prepareContent(titleShape: D2Node): string {
    const titleContent = titleShape.markdownContent || titleShape.label || '';
    const titleHtml = titleShape.markdownContent
      ? this.markdownConverter.convert(titleContent)
      : titleContent;
    return escapeXml(titleHtml);
  }
}

/**
 * Participant cell builder
 */
export class ParticipantCellBuilder {
  private readonly colorConverter: D2ColorConverter;

  constructor() {
    this.colorConverter = new D2ColorConverter();
  }

  /**
   * Create participant box XML
   */
  public build(participant: D2Node, x: number, y: number, cellId: string): string {
    const { participantWidth, participantHeight } = SEQUENCE_DIAGRAM_CONSTANTS;
    const escapedLabel = escapeXml(participant.label || participant.id);
    const style = this.buildStyle(participant);

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${style}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${participantWidth}" height="${participantHeight}" as="geometry"/>
        </mxCell>`;
  }

  private buildStyle(participant: D2Node): string {
    const d2ShapeName = participant.shape || 'rectangle';
    const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[d2ShapeName] || 'rectangle';
    const baseStyle = DRAWIO_SHAPE_STYLES[drawioStyleKey];
    const shapeModifier = isSquareShape(participant, d2ShapeName) ? STYLE_FRAGMENTS.aspectFixed : '';

    const fillColor = participant.style?.fill
      ? this.colorConverter.convert(participant.style.fill, DRAWIO_COLORS.sequenceParticipantBg)
      : DRAWIO_COLORS.sequenceParticipantBg;

    const strokeColor = participant.style?.stroke
      ? this.colorConverter.convert(participant.style.stroke, DRAWIO_COLORS.black)
      : DRAWIO_COLORS.black;

    const strokeWidth = participant.style?.strokeWidth || 2;

    return `${generateDrawioStyle(baseStyle, { fill: fillColor, stroke: strokeColor, strokeWidth })}${shapeModifier}`;
  }
}

/**
 * Lifeline cell builder
 */
export class LifelineCellBuilder {
  /**
   * Create lifeline endpoint and dashed line XML
   */
  public build(
    centerX: number,
    participantY: number,
    participantHeight: number,
    lifelineLength: number,
    endpointId: string,
    lineId: string
  ): { endpointCell: string; lifelineCell: string } {
    const { lifelineEndpointRadius, lifelineEndpointSize } = SEQUENCE_DIAGRAM_CONSTANTS;
    const endpointY = participantY + participantHeight + lifelineLength;

    const endpointCell = `        <mxCell id="${endpointId}" value="" style="ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=none;strokeColor=none;" vertex="1" parent="1">
          <mxGeometry x="${centerX - lifelineEndpointRadius}" y="${endpointY}" width="${lifelineEndpointSize}" height="${lifelineEndpointSize}" as="geometry"/>
        </mxCell>`;

    const lifelineCell = `        <mxCell id="${lineId}" value="" style="endArrow=none;dashed=1;html=1;strokeColor=${DRAWIO_COLORS.black};" edge="1" parent="1" source="${endpointId}">
          <mxGeometry width="50" height="50" relative="1" as="geometry">
            <mxPoint x="${centerX}" y="${endpointY}" as="sourcePoint"/>
            <mxPoint x="${centerX}" y="${participantY + participantHeight}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`;

    return { endpointCell, lifelineCell };
  }
}

/**
 * Message cell builder
 */
export class MessageCellBuilder {
  private readonly arrowDeterminer: ArrowTypeDeterminer;

  constructor() {
    this.arrowDeterminer = ArrowTypeFactory.createSequenceDiagramDeterminer();
  }

  /**
   * Create message arrow XML
   */
  public build(edge: D2Edge, sourceX: number, targetX: number, messageY: number, cellId: string): string {
    const arrows = this.arrowDeterminer.determine(edge);
    const strokeColor = edge.style?.stroke || DRAWIO_COLORS.black;
    const strokeWidth = edge.style?.strokeWidth || 2;
    const strokeDash = edge.style?.['stroke-dash'] || edge.style?.strokeDash;
    const dashStyle = strokeDash ? `dashed=1;dashPattern=${strokeDash} ${strokeDash};` : '';
    const escapedLabel = escapeXml(edge.label || '');
    const size = SEQUENCE_DIAGRAM_CONSTANTS.messageGeometrySize;

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};html=1;strokeColor=${strokeColor};strokeWidth=${strokeWidth};${dashStyle}" edge="1" parent="1">
          <mxGeometry width="${size}" height="${size}" relative="1" as="geometry">
            <mxPoint x="${sourceX}" y="${messageY}" as="sourcePoint"/>
            <mxPoint x="${targetX}" y="${messageY}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`;
  }
}
