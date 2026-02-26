import { DEFAULT_STYLES } from '@/lib/d2-parser/default-styles';
import {
  LABEL_BODY,
  LABEL_FILL,
  LABEL_HEADING,
  LABEL_ROW,
  LABEL_STROKE,
  SHAPE_CLASS,
  SHAPE_SQL_TABLE,
} from './bottom-panel-constants';
import type { NodeResolvedStyleColors, NodeStyleUiMeta } from './bottom-panel-types';

export type { NodeResolvedStyleColors, NodeStyleUiMeta, StrokeIconName } from './bottom-panel-types';

export function getNodeStyleUiMeta(shape?: string): NodeStyleUiMeta {
  if (shape === SHAPE_CLASS) {
    return {
      fillLabel: LABEL_HEADING,
      strokeLabel: LABEL_BODY,
      fillPlaceholder: DEFAULT_STYLES.fontColor,
      strokePlaceholder: DEFAULT_STYLES.fill,
      strokeIcon: 'layout',
    };
  }

  if (shape === SHAPE_SQL_TABLE) {
    return {
      fillLabel: LABEL_HEADING,
      strokeLabel: LABEL_ROW,
      fillPlaceholder: DEFAULT_STYLES.fill,
      strokePlaceholder: DEFAULT_STYLES.fill,
      strokeIcon: 'rows3',
    };
  }

  return {
    fillLabel: LABEL_FILL,
    strokeLabel: LABEL_STROKE,
    fillPlaceholder: DEFAULT_STYLES.fill,
    strokePlaceholder: DEFAULT_STYLES.stroke,
    strokeIcon: 'square',
  };
}

export function getNodeDefaultColors(shape?: string): NodeResolvedStyleColors {
  if (shape === SHAPE_CLASS) {
    return {
      fill: DEFAULT_STYLES.fontColor,
      stroke: DEFAULT_STYLES.fill,
    };
  }

  if (shape === SHAPE_SQL_TABLE) {
    return {
      fill: DEFAULT_STYLES.fill,
      stroke: DEFAULT_STYLES.fill,
    };
  }

  return {
    fill: DEFAULT_STYLES.fill,
    stroke: DEFAULT_STYLES.stroke,
  };
}

export function resolveNodeStyleColors(
  shape: string | undefined,
  fill: string | undefined,
  stroke: string | undefined
): NodeResolvedStyleColors {
  const defaults = getNodeDefaultColors(shape);
  return {
    fill: fill || defaults.fill,
    stroke: stroke || defaults.stroke,
  };
}
